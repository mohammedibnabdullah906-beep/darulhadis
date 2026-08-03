/**
 * TeacherDashboard.jsx - Overview stats + Live monitoring of active exam sessions
 */

import React, { useState, useEffect, useCallback } from 'react';
import Navbar from '../../components/Navbar';
import Modal  from '../../components/Modal';
import api    from '../../api/axios';
import { useSocket } from '../../context/SocketContext';
import toast from 'react-hot-toast';

// Format seconds into MM:SS
const formatTime = (secs) => {
  if (secs <= 0) return '00:00';
  const m = Math.floor(secs / 60).toString().padStart(2, '0');
  const s = (secs % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
};

const STATUS_BADGE = {
  'not-started': <span className="badge-gray">Not Started</span>,
  'in-progress':  <span className="badge-yellow">In Progress</span>,
  'submitted':    <span className="badge-green">Submitted</span>,
};

export default function TeacherDashboard() {
  const socket = useSocket();

  const [stats,    setStats]    = useState({ exams: 0, students: 0, results: 0 });
  const [sessions, setSessions] = useState([]);
  const [exams,    setExams]    = useState([]);
  const [loading,  setLoading]  = useState(true);

  // Extra time modal state
  const [extraModal,      setExtraModal]      = useState(false);
  const [selectedSession, setSelectedSession] = useState(null);
  const [extraMinutes,    setExtraMinutes]    = useState(5);
  const [givingTime,      setGivingTime]      = useState(false);

  // ── Fetch dashboard data ──────────────────────────────────────────────────
  const fetchData = useCallback(async () => {
    try {
      const [examsRes, studentsRes, resultsRes, sessionsRes] = await Promise.all([
        api.get('/exams'),
        api.get('/students'),
        api.get('/results'),
        api.get('/sessions/all'),
      ]);

      setExams(examsRes.data);
      setStats({
        exams:    examsRes.data.length,
        students: studentsRes.data.length,
        results:  resultsRes.data.length,
      });
      setSessions(sessionsRes.data);
    } catch (err) {
      console.error('Dashboard fetch error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    // Auto-refresh every 15 seconds for live status
    const interval = setInterval(fetchData, 15000);
    return () => clearInterval(interval);
  }, [fetchData]);

  // ── Socket.io: real-time updates ─────────────────────────────────────────
  useEffect(() => {
    if (!socket) return;

    // Join exam rooms for all teacher's exams
    exams.forEach((exam) => {
      socket.emit('teacher_join_exam', { examId: exam._id });
    });

    socket.on('student_started', (data) => {
      toast.success(`${data.studentName} started the exam!`);
      fetchData();
    });

    socket.on('student_submitted', (data) => {
      toast(`${data.name} submitted the exam.`, { icon: '✅' });
      fetchData();
    });

    socket.on('student_timer_update', ({ studentId, remainingSeconds }) => {
      setSessions((prev) =>
        prev.map((s) =>
          s.student?._id === studentId ? { ...s, remainingSeconds } : s
        )
      );
    });

    return () => {
      socket.off('student_started');
      socket.off('student_submitted');
      socket.off('student_timer_update');
    };
  }, [socket, exams, fetchData]);

  // ── Give extra time ───────────────────────────────────────────────────────
  const handleGiveExtraTime = async () => {
    if (!extraMinutes || extraMinutes < 1) {
      toast.error('Please enter at least 1 minute.');
      return;
    }
    setGivingTime(true);
    try {
      await api.post('/sessions/extra-time', {
        examId:      selectedSession.exam?._id || selectedSession.exam,
        studentId:   selectedSession.student?._id,
        extraMinutes: Number(extraMinutes),
      });
      toast.success(`Added ${extraMinutes} minute(s) to ${selectedSession.student?.name}`);
      setExtraModal(false);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add extra time.');
    } finally {
      setGivingTime(false);
    }
  };

  // ── Give extra time to ALL students in an exam ───────────────────────────
  const [bulkModal,      setBulkModal]      = useState(false);
  const [selectedExamId, setSelectedExamId] = useState('');
  const [bulkMinutes,    setBulkMinutes]    = useState(5);

  const handleBulkExtraTime = async () => {
    setGivingTime(true);
    try {
      await api.post('/sessions/extra-time', {
        examId:      selectedExamId,
        extraMinutes: Number(bulkMinutes),
        // no studentId = applies to all
      });
      toast.success(`Added ${bulkMinutes} min to all active students.`);
      setBulkModal(false);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed.');
    } finally {
      setGivingTime(false);
    }
  };

  const inProgressSessions = sessions.filter((s) => s.status === 'in-progress');

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Dashboard</h1>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-8">
          {[
            { label: 'Total Exams',    value: stats.exams,    icon: '📋', color: 'bg-blue-50 text-blue-700' },
            { label: 'Total Students', value: stats.students, icon: '🎓', color: 'bg-green-50 text-green-700' },
            { label: 'Submissions',    value: stats.results,  icon: '✅', color: 'bg-purple-50 text-purple-700' },
          ].map((s) => (
            <div key={s.label} className="card flex items-center gap-4">
              <div className={`w-14 h-14 rounded-xl flex items-center justify-center text-2xl ${s.color}`}>
                {s.icon}
              </div>
              <div>
                <p className="text-sm text-gray-500">{s.label}</p>
                <p className="text-3xl font-bold text-gray-900">{s.value}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Live Monitoring */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <h2 className="text-lg font-bold text-gray-900">🔴 Live Monitoring</h2>
              {inProgressSessions.length > 0 && (
                <span className="badge-red animate-pulse">{inProgressSessions.length} Active</span>
              )}
            </div>
            <div className="flex gap-2">
              {exams.length > 0 && (
                <button
                  onClick={() => { setSelectedExamId(exams[0]._id); setBulkModal(true); }}
                  className="btn-secondary text-sm"
                >
                  ⏱ Add Time (All)
                </button>
              )}
              <button onClick={fetchData} className="btn-secondary text-sm">
                🔄 Refresh
              </button>
            </div>
          </div>

          {loading ? (
            <div className="text-center py-10 text-gray-500">Loading sessions...</div>
          ) : sessions.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <p className="text-4xl mb-2">📊</p>
              <p>No exam sessions yet. Students will appear here when they start an exam.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100">
                    <th className="text-left py-3 px-4 font-semibold text-gray-600">Student</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-600">Exam</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-600">Status</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-600">Time Left</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-600">Started</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-600">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {sessions.map((s) => (
                    <tr key={s._id} className="border-b border-gray-50 hover:bg-gray-50">
                      <td className="py-3 px-4">
                        <p className="font-medium text-gray-900">{s.student?.name}</p>
                        <p className="text-xs text-gray-500">{s.student?.studentId}</p>
                      </td>
                      <td className="py-3 px-4 text-gray-700">{s.exam?.title || '—'}</td>
                      <td className="py-3 px-4">{STATUS_BADGE[s.status]}</td>
                      <td className="py-3 px-4">
                        {s.status === 'in-progress' ? (
                          <span className={`font-mono font-bold ${s.remainingSeconds < 120 ? 'text-red-600' : 'text-gray-800'}`}>
                            {formatTime(s.remainingSeconds)}
                          </span>
                        ) : '—'}
                      </td>
                      <td className="py-3 px-4 text-gray-500 text-xs">
                        {s.startedAt ? new Date(s.startedAt).toLocaleTimeString() : '—'}
                      </td>
                      <td className="py-3 px-4">
                        {s.status === 'in-progress' && (
                          <button
                            onClick={() => { setSelectedSession(s); setExtraMinutes(5); setExtraModal(true); }}
                            className="text-xs bg-green-100 text-green-700 hover:bg-green-200 px-3 py-1.5 rounded-lg font-medium transition-colors"
                          >
                            + Time
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      {/* Extra Time Modal (individual) */}
      <Modal isOpen={extraModal} onClose={() => setExtraModal(false)} title="⏱ Add Extra Time" size="sm">
        <p className="text-gray-600 mb-4">
          Add extra time for <strong>{selectedSession?.student?.name}</strong>
        </p>
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">Extra Minutes</label>
          <input
            type="number"
            min="1"
            max="120"
            value={extraMinutes}
            onChange={(e) => setExtraMinutes(e.target.value)}
            className="input-field"
          />
        </div>
        <div className="flex gap-3 justify-end">
          <button onClick={() => setExtraModal(false)} className="btn-secondary">Cancel</button>
          <button onClick={handleGiveExtraTime} disabled={givingTime} className="btn-primary">
            {givingTime ? 'Adding...' : 'Add Time'}
          </button>
        </div>
      </Modal>

      {/* Bulk Extra Time Modal */}
      <Modal isOpen={bulkModal} onClose={() => setBulkModal(false)} title="⏱ Add Time to All Students" size="sm">
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">Select Exam</label>
          <select value={selectedExamId} onChange={(e) => setSelectedExamId(e.target.value)} className="input-field">
            {exams.map((e) => <option key={e._id} value={e._id}>{e.title}</option>)}
          </select>
        </div>
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">Extra Minutes</label>
          <input
            type="number" min="1" max="120"
            value={bulkMinutes}
            onChange={(e) => setBulkMinutes(e.target.value)}
            className="input-field"
          />
        </div>
        <div className="flex gap-3 justify-end">
          <button onClick={() => setBulkModal(false)} className="btn-secondary">Cancel</button>
          <button onClick={handleBulkExtraTime} disabled={givingTime} className="btn-primary">
            {givingTime ? 'Adding...' : 'Add to All'}
          </button>
        </div>
      </Modal>
    </div>
  );
}
