/**
 * ExamPage.jsx - The main exam-taking page for students
 * Features:
 *  - Countdown timer (syncs extra time from teacher in real-time via Socket.io)
 *  - All question types: multiple-choice, true/false, short-answer
 *  - Auto-submit when timer reaches 0
 *  - Heartbeat to keep session alive
 *  - Warning before leaving page
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api    from '../../api/axios';
import { useSocket } from '../../context/SocketContext';
import { useAuth }   from '../../context/AuthContext';
import toast from 'react-hot-toast';

// Format seconds → MM:SS
const formatTime = (secs) => {
  if (secs <= 0) return '00:00';
  const m = Math.floor(secs / 60).toString().padStart(2, '0');
  const s = (secs % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
};

export default function ExamPage() {
  const { examId } = useParams();
  const navigate   = useNavigate();
  const { user }   = useAuth();
  const socket     = useSocket();

  // ── State ─────────────────────────────────────────────────────────────────
  const [exam,        setExam]        = useState(null);
  const [questions,   setQuestions]   = useState([]);
  const [answers,     setAnswers]     = useState({});   // { questionId: answer }
  const [timeLeft,    setTimeLeft]    = useState(0);    // in seconds
  const [loading,     setLoading]     = useState(true);
  const [submitting,  setSubmitting]  = useState(false);
  const [submitted,   setSubmitted]   = useState(false);
  const [started,     setStarted]     = useState(false);
  const [currentPage, setCurrentPage] = useState(0);   // paginate questions
  const [extraNotice, setExtraNotice] = useState(null); // extra time notification

  const startTimeRef    = useRef(null); // when exam started (Date)
  const timerRef        = useRef(null); // setInterval handle
  const heartbeatRef    = useRef(null); // heartbeat interval
  const submittedRef    = useRef(false);// prevent double submit
  const timeLeftRef     = useRef(0);   // latest timeLeft for callbacks

  const QUESTIONS_PER_PAGE = 5;

  // ── Load exam data ─────────────────────────────────────────────────────────
  useEffect(() => {
    const fetchExam = async () => {
      try {
        const [examRes, questionsRes] = await Promise.all([
          api.get(`/exams/${examId}`),
          api.get(`/questions/exam/${examId}`),
        ]);
        setExam(examRes.data);
        setQuestions(questionsRes.data);
      } catch (err) {
        toast.error('Failed to load exam.');
        navigate('/student/dashboard');
      } finally {
        setLoading(false);
      }
    };
    fetchExam();
  }, [examId, navigate]);

  // ── Submit exam ────────────────────────────────────────────────────────────
  const submitExam = useCallback(async (auto = false) => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    setSubmitting(true);

    // Stop timer and heartbeat
    clearInterval(timerRef.current);
    clearInterval(heartbeatRef.current);

    const timeTaken = startTimeRef.current
      ? Math.floor((Date.now() - startTimeRef.current.getTime()) / 1000)
      : 0;

    const answersPayload = questions.map((q) => ({
      questionId:  q._id,
      givenAnswer: answers[q._id] || '',
    }));

    try {
      await api.post('/results/submit', {
        examId,
        answers:       answersPayload,
        timeTaken,
        autoSubmitted: auto,
      });

      if (auto) {
        toast('⏰ Time is up! Exam auto-submitted.', { icon: '⏰', duration: 5000 });
      } else {
        toast.success('Exam submitted successfully!');
      }
      setSubmitted(true);

      // Leave socket room
      socket?.emit('student_leave_exam', { examId });

      setTimeout(() => navigate(`/student/result/${examId}`), 2000);
    } catch (err) {
      submittedRef.current = false;
      const msg = err.response?.data?.message || 'Submission failed. Try again.';
      if (msg.includes('already submitted')) {
        toast('You already submitted this exam.', { icon: 'ℹ️' });
        navigate(`/student/result/${examId}`);
      } else {
        toast.error(msg);
        setSubmitting(false);
      }
    }
  }, [answers, examId, navigate, questions, socket]);

  // ── Start exam session ─────────────────────────────────────────────────────
  const startExam = useCallback(async () => {
    try {
      const res = await api.post('/sessions/start', { examId });
      const { remainingSeconds, resumed } = res.data;

      setTimeLeft(remainingSeconds);
      timeLeftRef.current = remainingSeconds;
      startTimeRef.current = resumed
        ? new Date(Date.now() - ((exam.duration * 60 - remainingSeconds) * 1000))
        : new Date();

      setStarted(true);

      if (resumed) {
        toast('Resuming your exam session.', { icon: '▶️' });
      }

      // Join socket room
      socket?.emit('student_join_exam', { examId });

      // ── Countdown timer ──────────────────────────────────────────────────
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          const next = prev - 1;
          timeLeftRef.current = next;

          // Emit timer update to teacher every 5 seconds
          if (next % 5 === 0 && socket) {
            socket.emit('timer_update', { examId, remainingSeconds: next });
          }

          if (next <= 0) {
            clearInterval(timerRef.current);
            submitExam(true); // auto-submit
            return 0;
          }
          return next;
        });
      }, 1000);

      // ── Heartbeat every 30s ──────────────────────────────────────────────
      heartbeatRef.current = setInterval(async () => {
        try {
          await api.post('/sessions/heartbeat', {
            examId,
            remainingSeconds: timeLeftRef.current,
          });
        } catch {}
      }, 30000);

    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to start exam.';
      if (msg.includes('already submitted')) {
        toast('You already submitted this exam.', { icon: 'ℹ️' });
        navigate(`/student/result/${examId}`);
      } else {
        toast.error(msg);
      }
    }
  }, [exam, examId, socket, submitExam, navigate]);

  // ── Cleanup on unmount ─────────────────────────────────────────────────────
  useEffect(() => {
    return () => {
      clearInterval(timerRef.current);
      clearInterval(heartbeatRef.current);
    };
  }, []);

  // ── Warn before leaving (anti-cheat) ──────────────────────────────────────
  useEffect(() => {
    if (!started || submitted) return;
    const handler = (e) => {
      e.preventDefault();
      e.returnValue = 'Are you sure? Your exam progress may be lost.';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [started, submitted]);

  // ── Socket: receive extra time from teacher ────────────────────────────────
  useEffect(() => {
    if (!socket) return;

    socket.on('extra_time_granted', ({ remainingSeconds, extraSeconds, message }) => {
      // Update timer with new remaining time
      setTimeLeft(remainingSeconds);
      timeLeftRef.current = remainingSeconds;

      const mins = Math.floor(extraSeconds / 60);
      setExtraNotice(`+${mins} minute${mins !== 1 ? 's' : ''} added by teacher!`);
      toast.success(message || `Teacher added ${mins} extra minutes!`, { duration: 5000 });

      // Clear notice after 5 seconds
      setTimeout(() => setExtraNotice(null), 5000);
    });

    return () => socket.off('extra_time_granted');
  }, [socket]);

  // ── Answer handling ────────────────────────────────────────────────────────
  const handleAnswer = (questionId, value) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  };

  // ── Pagination ─────────────────────────────────────────────────────────────
  const totalPages    = Math.ceil(questions.length / QUESTIONS_PER_PAGE);
  const pageQuestions = questions.slice(
    currentPage * QUESTIONS_PER_PAGE,
    (currentPage + 1) * QUESTIONS_PER_PAGE
  );
  const answeredCount = Object.values(answers).filter((a) => a !== '').length;

  // ── Timer color ────────────────────────────────────────────────────────────
  const timerColor =
    timeLeft <= 60  ? 'text-red-600 animate-pulse' :
    timeLeft <= 300 ? 'text-orange-500' :
    'text-gray-900';

  // ── Loading state ──────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4" />
          <p className="text-gray-500">Loading exam...</p>
        </div>
      </div>
    );
  }

  // ── Submitted state ────────────────────────────────────────────────────────
  if (submitted) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="card text-center max-w-sm w-full">
          <div className="text-6xl mb-4">✅</div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Submitted!</h2>
          <p className="text-gray-500">Redirecting to your results...</p>
        </div>
      </div>
    );
  }

  // ── Pre-exam confirmation screen ───────────────────────────────────────────
  if (!started) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="card max-w-lg w-full text-center">
          <div className="text-5xl mb-4">📝</div>
          <h1 className="text-2xl font-bold text-gray-900 mb-1">{exam?.title}</h1>
          <p className="text-blue-600 font-medium mb-6">{exam?.subject}</p>

          <div className="grid grid-cols-2 gap-3 mb-6 text-sm">
            <div className="bg-blue-50 rounded-xl p-3">
              <p className="text-blue-500 text-xs mb-1">Duration</p>
              <p className="font-bold text-blue-800 text-lg">{exam?.duration} min</p>
            </div>
            <div className="bg-purple-50 rounded-xl p-3">
              <p className="text-purple-500 text-xs mb-1">Total Marks</p>
              <p className="font-bold text-purple-800 text-lg">{exam?.totalMarks}</p>
            </div>
            <div className="bg-green-50 rounded-xl p-3">
              <p className="text-green-500 text-xs mb-1">Questions</p>
              <p className="font-bold text-green-800 text-lg">{questions.length}</p>
            </div>
            <div className="bg-orange-50 rounded-xl p-3">
              <p className="text-orange-500 text-xs mb-1">Passing Marks</p>
              <p className="font-bold text-orange-800 text-lg">{exam?.passingMarks || '—'}</p>
            </div>
          </div>

          {exam?.description && (
            <p className="text-gray-500 text-sm mb-6 bg-gray-50 rounded-lg p-3">{exam.description}</p>
          )}

          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-6 text-sm text-yellow-800 text-left">
            <strong>⚠️ Instructions:</strong>
            <ul className="mt-1 space-y-1 list-disc list-inside">
              <li>Do not refresh or close the browser during the exam.</li>
              <li>The exam will auto-submit when time runs out.</li>
              <li>You cannot re-take the exam once submitted.</li>
            </ul>
          </div>

          <button onClick={startExam} className="w-full btn-primary py-3 text-base">
            Start Exam →
          </button>
        </div>
      </div>
    );
  }

  // ── Main exam UI ───────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Sticky Header with Timer */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-40 shadow-sm">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
          <div>
            <h1 className="font-bold text-gray-900 text-lg">{exam?.title}</h1>
            <p className="text-sm text-gray-500">{answeredCount} / {questions.length} answered</p>
          </div>

          {/* Timer */}
          <div className="text-center">
            {extraNotice && (
              <div className="text-xs text-green-600 font-semibold mb-0.5 animate-bounce">
                {extraNotice}
              </div>
            )}
            <div className={`font-mono text-3xl font-bold ${timerColor}`}>
              {formatTime(timeLeft)}
            </div>
            <div className="text-xs text-gray-400">remaining</div>
          </div>

          {/* Submit button */}
          <button
            onClick={() => {
              if (window.confirm('Are you sure you want to submit the exam?')) {
                submitExam(false);
              }
            }}
            disabled={submitting}
            className="btn-primary py-2 px-5"
          >
            {submitting ? 'Submitting...' : 'Submit Exam'}
          </button>
        </div>

        {/* Progress bar */}
        <div className="h-1 bg-gray-100">
          <div
            className="h-1 bg-blue-500 transition-all duration-300"
            style={{ width: `${(answeredCount / Math.max(questions.length, 1)) * 100}%` }}
          />
        </div>
      </div>

      <main className="max-w-4xl mx-auto px-4 py-8">
        <div className="flex gap-6">
          {/* Questions */}
          <div className="flex-1 space-y-6">
            {pageQuestions.map((q, idx) => {
              const globalIdx = currentPage * QUESTIONS_PER_PAGE + idx;
              const answered  = answers[q._id] !== undefined && answers[q._id] !== '';

              return (
                <div key={q._id}
                  className={`card border-2 transition-colors ${answered ? 'border-blue-200' : 'border-gray-100'}`}>
                  {/* Question header */}
                  <div className="flex items-start gap-3 mb-4">
                    <span className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 ${
                      answered ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600'
                    }`}>
                      {globalIdx + 1}
                    </span>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                          q.questionType === 'multiple-choice' ? 'bg-blue-50 text-blue-600' :
                          q.questionType === 'true-false'      ? 'bg-purple-50 text-purple-600' :
                          'bg-green-50 text-green-600'
                        }`}>
                          {q.questionType === 'multiple-choice' ? 'Multiple Choice' :
                           q.questionType === 'true-false'      ? 'True / False' :
                           'Short Answer'}
                        </span>
                        <span className="text-xs text-gray-400">{q.marks} mark{q.marks !== 1 ? 's' : ''}</span>
                      </div>
                      <p className="text-gray-900 font-medium leading-relaxed">{q.questionText}</p>
                    </div>
                  </div>

                  {/* Multiple Choice */}
                  {q.questionType === 'multiple-choice' && (
                    <div className="space-y-2 ml-11">
                      {q.options.map((opt, i) => (
                        <label
                          key={i}
                          className={`flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer transition-all ${
                            answers[q._id] === opt
                              ? 'border-blue-500 bg-blue-50'
                              : 'border-gray-100 hover:border-gray-300 hover:bg-gray-50'
                          }`}
                        >
                          <input
                            type="radio"
                            name={`q_${q._id}`}
                            value={opt}
                            checked={answers[q._id] === opt}
                            onChange={() => handleAnswer(q._id, opt)}
                            className="accent-blue-600"
                          />
                          <span className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center text-xs font-bold text-gray-600 flex-shrink-0">
                            {String.fromCharCode(65 + i)}
                          </span>
                          <span className="text-gray-800">{opt}</span>
                        </label>
                      ))}
                    </div>
                  )}

                  {/* True / False */}
                  {q.questionType === 'true-false' && (
                    <div className="flex gap-4 ml-11">
                      {['True', 'False'].map((val) => (
                        <label
                          key={val}
                          className={`flex-1 flex items-center justify-center gap-2 p-3 rounded-xl border-2 cursor-pointer transition-all font-medium ${
                            answers[q._id] === val
                              ? val === 'True'
                                ? 'border-green-500 bg-green-50 text-green-700'
                                : 'border-red-500 bg-red-50 text-red-700'
                              : 'border-gray-100 hover:border-gray-300 text-gray-700'
                          }`}
                        >
                          <input
                            type="radio"
                            name={`q_${q._id}`}
                            value={val}
                            checked={answers[q._id] === val}
                            onChange={() => handleAnswer(q._id, val)}
                            className="accent-blue-600"
                          />
                          {val === 'True' ? '✓ True' : '✗ False'}
                        </label>
                      ))}
                    </div>
                  )}

                  {/* Short Answer */}
                  {q.questionType === 'short-answer' && (
                    <div className="ml-11">
                      <textarea
                        value={answers[q._id] || ''}
                        onChange={(e) => handleAnswer(q._id, e.target.value)}
                        rows={3}
                        placeholder="Write your answer here..."
                        className="input-field resize-none"
                      />
                    </div>
                  )}
                </div>
              );
            })}

            {/* Pagination controls */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between pt-2">
                <button
                  onClick={() => setCurrentPage((p) => Math.max(0, p - 1))}
                  disabled={currentPage === 0}
                  className="btn-secondary disabled:opacity-40"
                >
                  ← Previous
                </button>
                <span className="text-sm text-gray-500">
                  Page {currentPage + 1} of {totalPages}
                </span>
                <button
                  onClick={() => setCurrentPage((p) => Math.min(totalPages - 1, p + 1))}
                  disabled={currentPage === totalPages - 1}
                  className="btn-secondary disabled:opacity-40"
                >
                  Next →
                </button>
              </div>
            )}
          </div>

          {/* Sidebar: question navigator */}
          <div className="w-48 flex-shrink-0 hidden lg:block">
            <div className="card sticky top-24">
              <h3 className="text-sm font-semibold text-gray-700 mb-3">Questions</h3>
              <div className="grid grid-cols-5 gap-1">
                {questions.map((q, i) => {
                  const isAnswered = answers[q._id] !== undefined && answers[q._id] !== '';
                  const page       = Math.floor(i / QUESTIONS_PER_PAGE);
                  return (
                    <button
                      key={q._id}
                      onClick={() => setCurrentPage(page)}
                      className={`w-7 h-7 rounded text-xs font-medium transition-colors ${
                        isAnswered
                          ? 'bg-blue-600 text-white'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      } ${page === currentPage ? 'ring-2 ring-blue-400' : ''}`}
                    >
                      {i + 1}
                    </button>
                  );
                })}
              </div>
              <div className="mt-3 pt-3 border-t border-gray-100 text-xs text-gray-500 space-y-1">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded bg-blue-600" />
                  <span>Answered ({answeredCount})</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded bg-gray-100 border border-gray-300" />
                  <span>Unanswered ({questions.length - answeredCount})</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
