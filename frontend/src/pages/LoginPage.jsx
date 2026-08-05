/**
 * LoginPage.jsx - Unified login for both Teacher and Student
 */

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import toast from 'react-hot-toast';

export default function LoginPage() {
  const [role,     setRole]     = useState('student');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading,  setLoading]  = useState(false);
  const [serverStatus, setServerStatus] = useState('checking');

  const { login } = useAuth();
  const navigate  = useNavigate();

  // Check if backend is awake on mount
  useEffect(() => {
    let interval;
    const checkServer = async () => {
      try {
        await api.get('/health');
        setServerStatus('online');
      } catch {
        setServerStatus('waking');
        interval = setInterval(async () => {
          try {
            await api.get('/health');
            setServerStatus('online');
            clearInterval(interval);
          } catch {}
        }, 5000);
      }
    };
    checkServer();
    return () => clearInterval(interval);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      toast.error('Please enter username and password.');
      return;
    }
    if (serverStatus === 'waking') {
      toast('Server is waking up, please wait...', { icon: '⏳' });
      return;
    }
    setLoading(true);
    try {
      const user = await login(username.trim(), password);
      if (user.role !== role) {
        toast.error(`This account is not a ${role} account.`);
        setLoading(false);
        return;
      }
      toast.success(`Welcome, ${user.name}!`);
      navigate(role === 'teacher' ? '/teacher/dashboard' : '/student/dashboard');
    } catch (err) {
      const msg = err.response?.data?.message || 'Login failed. Check your credentials.';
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

        {/* Server status banner */}
        {serverStatus === 'checking' && (
          <div className="bg-blue-500/30 border border-blue-300/30 rounded-xl p-3 mb-4 flex items-center gap-2 text-white text-sm">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white flex-shrink-0" />
            Connecting to server...
          </div>
        )}
        {serverStatus === 'waking' && (
          <div className="bg-yellow-500/20 border border-yellow-300/30 rounded-xl p-3 mb-4 text-yellow-100 text-sm">
            <div className="flex items-center gap-2 mb-1">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-yellow-200 flex-shrink-0" />
              <strong>Server is waking up...</strong>
            </div>
            <p className="text-xs opacity-80">This takes 30-60 seconds. Please wait...</p>
          </div>
        )}
        {serverStatus === 'online' && (
          <div className="bg-green-500/20 border border-green-300/30 rounded-xl p-3 mb-4 flex items-center gap-2 text-green-100 text-sm">
            <span>✅</span> Server is online and ready!
          </div>
        )}

        {/* Card */}
        <div className="bg-white rounded-2xl shadow-2xl p-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6 text-center">Sign In</h2>

          {/* Role Toggle */}
          <div className="flex bg-gray-100 rounded-xl p-1 mb-6">
            {['student', 'teacher'].map((r) => (
              <button key={r} type="button" onClick={() => setRole(r)}
                className={`flex-1 py-2 px-4 rounded-lg text-sm font-semibold transition-all ${
                  role === r ? 'bg-white shadow text-blue-700' : 'text-gray-500 hover:text-gray-700'
                }`}>
                {r === 'teacher' ? '👨‍🏫 Teacher' : '🎓 Student'}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Username</label>
              <input type="text" value={username} onChange={(e) => setUsername(e.target.value)}
                placeholder={role === 'teacher' ? 'e.g. teacher' : 'e.g. student01'}
                className="input-field" autoFocus />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password" className="input-field" />
            </div>
            <button type="submit" disabled={loading || serverStatus !== 'online'}
              className="w-full btn-primary py-3 text-base mt-2">
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                  </svg>
                  Signing in...
                </span>
              ) : serverStatus === 'waking' ? '⏳ Waiting for server...'
                : serverStatus === 'checking' ? 'Connecting...'
                : 'Sign In'}
            </button>
          </form>

          <div className="mt-4 p-3 bg-blue-50 rounded-lg text-xs text-blue-700">
            <strong>Default Teacher:</strong> username: <code>teacher</code> / password: <code>teacher123</code>
          </div>
        </div>
      </div>
    </div>
  );
}
