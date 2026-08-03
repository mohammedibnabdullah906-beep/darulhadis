/**
 * App.jsx - Root component with routing and auth providers
 */

import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';

// Auth Pages
import LoginPage from './pages/LoginPage';

// Teacher Pages
import TeacherDashboard from './pages/teacher/TeacherDashboard';
import TeacherExams     from './pages/teacher/TeacherExams';
import TeacherStudents  from './pages/teacher/TeacherStudents';
import TeacherResults   from './pages/teacher/TeacherResults';
import ExamEditor       from './pages/teacher/ExamEditor';

// Student Pages
import StudentDashboard from './pages/student/StudentDashboard';
import ExamPage         from './pages/student/ExamPage';
import ResultPage       from './pages/student/ResultPage';

// ─── Spinner ──────────────────────────────────────────────────────────────────
const Spinner = () => (
  <div className="min-h-screen flex items-center justify-center bg-gray-50">
    <div className="text-center">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4" />
      <p className="text-gray-400 text-sm">Loading...</p>
    </div>
  </div>
);

// ─── Protected Route ──────────────────────────────────────────────────────────
const ProtectedRoute = ({ children, role }) => {
  const { user, loading } = useAuth();

  if (loading) return <Spinner />;

  if (!user) return <Navigate to="/" replace />;

  // Wrong role → redirect to their own dashboard
  if (role && user.role !== role) {
    return <Navigate to={
      user.role === 'teacher' ? '/teacher/dashboard' : '/student/dashboard'
    } replace />;
  }

  return children;
};

// ─── Routes ───────────────────────────────────────────────────────────────────
const AppRoutes = () => {
  const { user, loading } = useAuth();

  if (loading) return <Spinner />;

  return (
    <Routes>
      {/* Public login page */}
      <Route
        path="/"
        element={
          user
            ? <Navigate to={user.role === 'teacher' ? '/teacher/dashboard' : '/student/dashboard'} replace />
            : <LoginPage />
        }
      />

      {/* Teacher Routes */}
      <Route path="/teacher/dashboard" element={<ProtectedRoute role="teacher"><TeacherDashboard /></ProtectedRoute>} />
      <Route path="/teacher/exams"     element={<ProtectedRoute role="teacher"><TeacherExams /></ProtectedRoute>} />
      <Route path="/teacher/exams/:id" element={<ProtectedRoute role="teacher"><ExamEditor /></ProtectedRoute>} />
      <Route path="/teacher/students"  element={<ProtectedRoute role="teacher"><TeacherStudents /></ProtectedRoute>} />
      <Route path="/teacher/results"   element={<ProtectedRoute role="teacher"><TeacherResults /></ProtectedRoute>} />

      {/* Student Routes */}
      <Route path="/student/dashboard"      element={<ProtectedRoute role="student"><StudentDashboard /></ProtectedRoute>} />
      <Route path="/student/exam/:examId"   element={<ProtectedRoute role="student"><ExamPage /></ProtectedRoute>} />
      <Route path="/student/result/:examId" element={<ProtectedRoute role="student"><ResultPage /></ProtectedRoute>} />

      {/* Catch-all → login */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

// ─── Root ─────────────────────────────────────────────────────────────────────
export default function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <AppRoutes />
      </SocketProvider>
    </AuthProvider>
  );
}
