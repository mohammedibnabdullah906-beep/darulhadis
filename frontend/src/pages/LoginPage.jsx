/**
 * LoginPage.jsx - Unified login for both Teacher and Student
 * User selects their role, enters credentials, gets redirected by role
 */

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function LoginPage() {
  const [role,     setRole]     = useState('student'); // 'teacher' | 'student'
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading,  setLoading]  = useState(false);

  const { login }  = useAuth();
  const navigate   = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!username.trim() || !password.trim()) {
      toast.error('Please enter username and password.');
      return;
    }

    setLoading(true);
    try {
      const user = await login(username.trim(), password);

      // Verify role matches selection
      if (user.role !== role) {
        toast.error(`This account is not a ${role} account.`);
        setLoading(false);
        return;
      }

      toast.success(`Welcome, ${user.name}!`);
      navigate(role === 'teacher' ? '/teacher/dashboard' : '/student/dashboard');
    } catch (err) {
      let msg;
      if (!err.response) {
        msg = import.meta.env.VITE_API_URL
          ? 'Cannot reach the server. If this is a new visit, wait a minute and try again (Render free tier wakes up slowly).'
          : 'Backend is not configured. Set VITE_API_URL on Vercel to your Render URL, then redeploy.';
      } else {
        msg = err.response.data?.message || 'Login failed. Check your credentials.';
      }
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-white rounded-2xl shadow-lg mb-4">
            <span className="text-3xl">📝</span>
          </div>
          <h1 className="text-3xl font-bold text-white">ExamSys</h1>
          <p className="text-blue-200 mt-1">Online Examination System</p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl shadow-2xl p-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6 text-center">Sign In</h2>

          {/* Role Toggle */}
          <div className="flex bg-gray-100 rounded-xl p-1 mb-6">
            {['student', 'teacher'].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRole(r)}
                className={`flex-1 py-2 px-4 rounded-lg text-sm font-semibold transition-all ${
                  role === r
                    ? 'bg-white shadow text-blue-700'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                {r === 'teacher' ? '👨‍🏫 Teacher' : '🎓 Student'}
              </button>
            ))}
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Username</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={role === 'teacher' ? 'e.g. teacher' : 'e.g. student01'}
                className="input-field"
                autoFocus
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="input-field"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full btn-primary py-3 text-base mt-2"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                  </svg>
                  Signing in...
                </span>
              ) : 'Sign In'}
            </button>
          </form>

          {/* Hint box */}
          <div className="mt-6 p-3 bg-blue-50 rounded-lg text-xs text-blue-700">
            <strong>Default Teacher Account:</strong> username: <code>teacher</code> / password: <code>teacher123</code>
            <br />
            <span className="text-blue-500">Run <code>POST /api/auth/seed-teacher</code> to create it first.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
