/**
 * TeacherResults.jsx - View all exam results with filtering and export
 */

import React, { useState, useEffect } from 'react';
import Navbar from '../../components/Navbar';
import api    from '../../api/axios';
import toast  from 'react-hot-toast';

export default function TeacherResults() {
  const [results,  setResults]  = useState([]);
  const [exams,    setExams]    = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [search,   setSearch]   = useState('');
  const [examFilter, setExamFilter] = useState('');

  const fetchResults = async () => {
    try {
      const params = new URLSearchParams();
      if (examFilter) params.append('examId', examFilter);
      if (search)     params.append('search', search);

      const res = await api.get(`/results?${params}`);
      setResults(res.data);
    } catch {
      toast.error('Failed to load results.');
    } finally {
      setLoading(false);
    }
  };

  const fetchExams = async () => {
    try {
      const res = await api.get('/exams');
      setExams(res.data);
    } catch {}
  };

  useEffect(() => {
    fetchExams();
    fetchResults();
  }, []);

  useEffect(() => {
    fetchResults();
  }, [examFilter]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchResults();
  };

  // ── Export to CSV ─────────────────────────────────────────────────────────
  const exportCSV = () => {
    if (results.length === 0) return toast.error('No results to export.');
    const headers = ['Student Name', 'Username', 'Student ID', 'Section', 'Exam', 'Subject', 'Score', 'Total', 'Percentage', 'Passed', 'Submitted At'];
    const rows = results.map((r) => [
      r.student?.name,
      r.student?.username,
      r.student?.studentId,
      r.student?.section,
      r.exam?.title,
      r.exam?.subject,
      r.totalScore,
      r.exam?.totalMarks,
      `${r.percentage}%`,
      r.passed ? 'Yes' : 'No',
      new Date(r.submittedAt).toLocaleString(),
    ]);

    const csv = [headers, ...rows].map((row) => row.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = `exam_results_${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Results exported as CSV!');
  };

  const avg = results.length
    ? Math.round(results.reduce((s, r) => s + r.percentage, 0) / results.length)
    : 0;
  const passCount = results.filter((r) => r.passed).length;

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Results</h1>
          <button onClick={exportCSV} className="btn-secondary">
            📥 Export CSV
          </button>
        </div>

        {/* Summary cards */}
        {results.length > 0 && (
          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="card text-center">
              <p className="text-sm text-gray-500">Total Submissions</p>
              <p className="text-3xl font-bold text-gray-900">{results.length}</p>
            </div>
            <div className="card text-center">
              <p className="text-sm text-gray-500">Average Score</p>
              <p className="text-3xl font-bold text-blue-600">{avg}%</p>
            </div>
            <div className="card text-center">
              <p className="text-sm text-gray-500">Pass Rate</p>
              <p className="text-3xl font-bold text-green-600">
                {results.length ? Math.round((passCount / results.length) * 100) : 0}%
              </p>
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="flex flex-wrap gap-3 mb-6">
          <select
            value={examFilter}
            onChange={(e) => setExamFilter(e.target.value)}
            className="input-field w-auto"
          >
            <option value="">All Exams</option>
            {exams.map((e) => <option key={e._id} value={e._id}>{e.title}</option>)}
          </select>

          <form onSubmit={handleSearch} className="flex gap-2">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student name/ID..."
              className="input-field w-64"
            />
            <button type="submit" className="btn-secondary">Search</button>
            {(search || examFilter) && (
              <button type="button" onClick={() => { setSearch(''); setExamFilter(''); }}
                className="btn-secondary">Clear</button>
            )}
          </form>
        </div>

        {/* Table */}
        {loading ? (
          <div className="text-center py-20 text-gray-400">Loading...</div>
        ) : results.length === 0 ? (
          <div className="card text-center py-16 text-gray-400">
            <p className="text-4xl mb-3">📊</p>
            <p>No results found.</p>
          </div>
        ) : (
          <div className="card overflow-hidden p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-100">
                  <tr>
                    {['Student', 'ID / Section', 'Exam', 'Score', 'Percentage', 'Status', 'Submitted'].map(h => (
                      <th key={h} className="text-left py-3 px-4 font-semibold text-gray-600">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {results.map((r) => (
                    <tr key={r._id} className="border-b border-gray-50 hover:bg-gray-50">
                      <td className="py-3 px-4">
                        <p className="font-medium text-gray-900">{r.student?.name}</p>
                        <p className="text-xs text-gray-500">{r.student?.username}</p>
                      </td>
                      <td className="py-3 px-4 text-gray-600">
                        <p>{r.student?.studentId || '—'}</p>
                        <p className="text-xs text-gray-400">{r.student?.section || ''}</p>
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-medium text-gray-800">{r.exam?.title}</p>
                        <p className="text-xs text-gray-500">{r.exam?.subject}</p>
                      </td>
                      <td className="py-3 px-4 font-semibold text-gray-900">
                        {r.totalScore} / {r.exam?.totalMarks}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 bg-gray-200 rounded-full h-1.5 w-16">
                            <div
                              className={`h-1.5 rounded-full ${r.percentage >= 50 ? 'bg-green-500' : 'bg-red-500'}`}
                              style={{ width: `${Math.min(r.percentage, 100)}%` }}
                            />
                          </div>
                          <span className="font-medium">{r.percentage}%</span>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className={r.passed ? 'badge-green' : 'badge-red'}>
                          {r.passed ? 'Pass' : 'Fail'}
                        </span>
                        {r.autoSubmitted && (
                          <span className="ml-1 badge-yellow text-xs">Auto</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-gray-500 text-xs">
                        {new Date(r.submittedAt).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
