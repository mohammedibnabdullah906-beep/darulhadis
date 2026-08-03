/**
 * Navbar.jsx - Top navigation bar with user info and logout
 */

import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const teacherLinks = [
  { to: '/teacher/dashboard', label: 'Dashboard' },
  { to: '/teacher/exams',     label: 'Exams' },
  { to: '/teacher/students',  label: 'Students' },
  { to: '/teacher/results',   label: 'Results' },
];

export default function Navbar() {
  const { user, logout } = useAuth();
  const location         = useLocation();
  const navigate         = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  if (!user) return null;

  const links = user.role === 'teacher' ? teacherLinks : [];

  return (
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-50 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          {/* Logo */}
          <div className="flex items-center gap-8">
            <Link to={user.role === 'teacher' ? '/teacher/dashboard' : '/student/dashboard'}
              className="flex items-center gap-2 font-bold text-xl text-blue-600">
              📝 <span>ExamSys</span>
            </Link>

            {/* Nav links (teacher only) */}
            <div className="hidden md:flex items-center gap-1">
              {links.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    location.pathname.startsWith(link.to)
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  {link.label}
                </Link>
              ))}
            </div>
          </div>

          {/* User info + logout */}
          <div className="flex items-center gap-4">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-semibold text-gray-800">{user.name}</p>
              <p className="text-xs text-gray-500 capitalize">{user.role}</p>
            </div>
            <div className="h-9 w-9 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold text-sm">
              {user.name.charAt(0).toUpperCase()}
            </div>
            <button onClick={handleLogout}
              className="text-sm text-gray-500 hover:text-red-600 transition-colors font-medium">
              Logout
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}
