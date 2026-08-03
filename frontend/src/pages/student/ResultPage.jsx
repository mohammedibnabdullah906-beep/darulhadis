/**
 * ResultPage.jsx - Shows a student's result after submitting an exam
 * Displays score, percentage, pass/fail, and per-question breakdown
 */

import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api  from '../../api/axios';
import toast from 'react-hot-toast';

export default function ResultPage() {
  const { examId } = useParams();
  const navigate   = useNavigate();
  const [result,  setResult]  = useState(null);
  const [loading, setLoading] = useState(true);
  const [showAnswers, setShowAnswers] = useState(false);

  useEffect(() => {
    const fetchResult = async () => {
      try {
        const res = await api.get(`/results/my/${examId}`);
        setResult(res.data);
      } catch (err) {
        const msg = err.response?.data?.message || 'Failed to load result.';
        if (msg.includes('not available')) {
          toast('Results are not available yet. Check back later.', { icon: 'ℹ️' });
          navigate('/student/dashboard');
        } else if (msg.includes('not found')) {
          toast.error('No result found for this exam.');
          navigate('/student/dashboard');
        } else {
          toast.error(msg);
        }
      } finally {
        setLoading(false);
      }
    };
    fetchResult();
  }, [examId, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4" />
          <p className="text-gray-500">Loading results...</p>
        </div>
      </div>
    );
  }

  if (!result) return null;

  const { exam, totalScore, percentage, passed, answers, timeTaken, autoSubmitted } = result;

  // Format time taken
  const formatTimeTaken = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}m ${s}s`;
  };

  const correctCount = answers.filter((a) => a.isCorrect).length;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-3xl mx-auto px-4 py-4 flex items-center justify-between">
          <button onClick={() => navigate('/student/dashboard')}
            className="text-gray-500 hover:text-gray-700 font-medium text-sm">
            ← Back to Dashboard
          </button>
          <h1 className="font-bold text-gray-900">Exam Result</h1>
          <div />
        </div>
      </div>

      <main className="max-w-3xl mx-auto px-4 py-8">
        {/* Result card */}
        <div className={`rounded-2xl p-8 text-center text-white mb-6 shadow-lg ${
          passed
            ? 'bg-gradient-to-br from-green-500 to-emerald-600'
            : 'bg-gradient-to-br from-red-500 to-rose-600'
        }`}>
          <div className="text-6xl mb-3">{passed ? '🎉' : '📚'}</div>
          <h2 className="text-3xl font-bold mb-1">{passed ? 'Congratulations!' : 'Keep Trying!'}</h2>
          <p className="text-lg opacity-90 mb-6">{exam?.title}</p>

          {/* Big score circle */}
          <div className="inline-flex flex-col items-center justify-center w-36 h-36 rounded-full bg-white/20 border-4 border-white/40 mb-6">
            <span className="text-4xl font-black">{percentage}%</span>
            <span className="text-sm opacity-80">score</span>
          </div>

          <div className="grid grid-cols-3 gap-4 text-sm">
            <div className="bg-white/20 rounded-xl p-3">
              <p className="opacity-75 text-xs mb-1">Marks</p>
              <p className="font-bold text-lg">{totalScore} / {exam?.totalMarks}</p>
            </div>
            <div className="bg-white/20 rounded-xl p-3">
              <p className="opacity-75 text-xs mb-1">Correct</p>
              <p className="font-bold text-lg">{correctCount} / {answers.length}</p>
            </div>
            <div className="bg-white/20 rounded-xl p-3">
              <p className="opacity-75 text-xs mb-1">Time Taken</p>
              <p className="font-bold text-lg">{formatTimeTaken(timeTaken || 0)}</p>
            </div>
          </div>

          {autoSubmitted && (
            <div className="mt-4 inline-flex items-center gap-2 bg-white/20 rounded-lg px-4 py-2 text-sm">
              ⏰ Auto-submitted when time ran out
            </div>
          )}
        </div>

        {/* Exam info */}
        <div className="card mb-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center text-sm">
            <div>
              <p className="text-gray-400 text-xs">Subject</p>
              <p className="font-semibold text-gray-800">{exam?.subject}</p>
            </div>
            <div>
              <p className="text-gray-400 text-xs">Total Marks</p>
              <p className="font-semibold text-gray-800">{exam?.totalMarks}</p>
            </div>
            <div>
              <p className="text-gray-400 text-xs">Passing Marks</p>
              <p className="font-semibold text-gray-800">{exam?.passingMarks || '—'}</p>
            </div>
            <div>
              <p className="text-gray-400 text-xs">Result</p>
              <span className={passed ? 'badge-green' : 'badge-red'}>
                {passed ? 'PASS' : 'FAIL'}
              </span>
            </div>
          </div>
        </div>

        {/* Answer breakdown toggle */}
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-gray-900">Answer Breakdown</h3>
          <button
            onClick={() => setShowAnswers(!showAnswers)}
            className="btn-secondary text-sm"
          >
            {showAnswers ? 'Hide Answers' : 'Show Answers'}
          </button>
        </div>

        {showAnswers && (
          <div className="space-y-4">
            {answers.map((a, idx) => (
              <div key={idx}
                className={`card border-2 ${a.isCorrect ? 'border-green-200' : 'border-red-200'}`}>
                <div className="flex items-start gap-3">
                  <span className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 ${
                    a.isCorrect ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                  }`}>
                    {a.isCorrect ? '✓' : '✗'}
                  </span>
                  <div className="flex-1">
                    <p className="font-medium text-gray-900 mb-2">
                      {idx + 1}. {a.question?.questionText}
                    </p>

                    {/* Student's answer */}
                    <div className={`text-sm px-3 py-1.5 rounded-lg mb-1 ${
                      a.isCorrect
                        ? 'bg-green-50 text-green-700'
                        : 'bg-red-50 text-red-700'
                    }`}>
                      <span className="font-medium">Your answer: </span>
                      {a.givenAnswer || <em className="opacity-60">No answer</em>}
                    </div>

                    {/* Correct answer (only if wrong) */}
                    {!a.isCorrect && a.question?.correctAnswer && (
                      <div className="text-sm px-3 py-1.5 rounded-lg bg-green-50 text-green-700">
                        <span className="font-medium">Correct answer: </span>
                        {a.question.correctAnswer}
                      </div>
                    )}

                    <p className="text-xs text-gray-400 mt-1">
                      {a.marksAwarded} / {a.question?.marks} marks
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="mt-8 text-center">
          <button onClick={() => navigate('/student/dashboard')} className="btn-primary px-8">
            Back to Dashboard
          </button>
        </div>
      </main>
    </div>
  );
}
