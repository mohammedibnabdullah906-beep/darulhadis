/**
 * StudentDashboard.jsx - Shows available exams and past results for the student
 */

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../../components/Navbar';
import api    from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

export default function StudentDashboard() {
  const { user }   = useAuth();
  const navigate   = useNavigate();
  const [exams,       setExams]       = useState([]);
  const [submittedIds, setSubmittedIds] = useState([]); // exam IDs already submitted
  const [loading,     setLoading]     = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Fetch available exams for this student
        const examsRes = await api.get('/exams');
        setExams(examsRes.data || []);

        // Check which exams the student already submitted
        // by loading each exam's session status
        try {
          const sessionsRes = await api.get('/sessions/my-submitted');
          setSubmittedIds(sessionsRes.data || []);
        } catch {
          // endpoint may not exist - ignore silently
          setSubmittedIds([]);
        }
      } catch (err) {
        console.error('Dashboard error:', err);
        toast.error('Failed to load exams.');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const isSubmitted = (examId) =>
    submittedIds.includes(examId) || submittedIds.includes(examId?.toString());

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome banner */}
        <div className="bg-gradient-to-r from-blue-600 to-indigo-700 rounded-2xl p-6 text-white mb-8">
          <h1 className="text-2xl font-bold mb-1">Welcome, {user?.name}! 👋</h1>
          <p className="text-blue-100 text-sm">
            {user?.studentId && `ID: ${user.studentId}`}
            {user?.studentId && user?.section && ' • '}
            {user?.section && `Section: ${user.section}`}
          </p>
        </div>

        <h2 className="text-xl font-bold text-gray-900 mb-4">Available Exams</h2>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="text-center">
              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600 mx-auto mb-3" />
              <p className="text-gray-400">Loading exams...</p>
            </div>
          </div>
        ) : exams.length === 0 ? (
          <div className="card text-center py-16 text-gray-400">
            <p className="text-5xl mb-3">📋</p>
            <p className="font-medium">No exams available right now.</p>
            <p className="text-sm mt-1">Check back later!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {exams.map((exam) => {
              const submitted = isSubmitted(exam._id);
              return (
                <div key={exam._id} className="card hover:shadow-md transition-shadow">
                  {/* Header */}
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1 min-w-0 mr-3">
                      <h3 className="font-bold text-gray-900 text-lg leading-tight">{exam.title}</h3>
                      <p className="text-sm text-blue-600 font-medium mt-0.5">{exam.subject}</p>
                    </div>
                    {submitted
                      ? <span className="badge-green flex-shrink-0">Completed</span>
                      : <span className="badge-blue flex-shrink-0">Available</span>}
                  </div>

                  {exam.description && (
                    <p className="text-sm text-gray-500 mb-3 line-clamp-2">{exam.description}</p>
                  )}

                  {/* Info grid */}
                  <div className="grid grid-cols-2 gap-2 mb-4 text-sm">
                    <div className="bg-blue-50 rounded-lg p-2.5 text-center">
                      <p className="text-blue-400 text-xs mb-0.5">⏱ Duration</p>
                      <p className="font-bold text-blue-800">{exam.duration} min</p>
                    </div>
                    <div className="bg-purple-50 rounded-lg p-2.5 text-center">
                      <p className="text-purple-400 text-xs mb-0.5">🎯 Total Marks</p>
                      <p className="font-bold text-purple-800">{exam.totalMarks}</p>
                    </div>
                  </div>

                  {/* Action buttons */}
                  {submitted ? (
                    <div className="flex gap-2">
                      <div className="flex-1 text-center py-2 bg-green-50 text-green-700 rounded-lg text-sm font-medium border border-green-200">
                        ✅ Already Submitted
                      </div>
                      {exam.showResultToStudent && (
                        <button
                          onClick={() => navigate(`/student/result/${exam._id}`)}
                          className="btn-secondary text-sm py-2 px-3"
                        >
                          View Result
                        </button>
                      )}
                    </div>
                  ) : (
                    <button
                      onClick={() => navigate(`/student/exam/${exam._id}`)}
                      className="w-full btn-primary py-2.5"
                    >
                      Start Exam →
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
