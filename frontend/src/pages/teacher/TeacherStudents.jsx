/**
 * TeacherStudents.jsx - Register, edit, delete students
 */

import React, { useState, useEffect } from 'react';
import Navbar        from '../../components/Navbar';
import Modal         from '../../components/Modal';
import ConfirmDialog from '../../components/ConfirmDialog';
import api           from '../../api/axios';
import toast         from 'react-hot-toast';

const EMPTY = { name: '', username: '', email: '', password: '', studentId: '', section: '' };

export default function TeacherStudents() {
  const [students,  setStudents]  = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [search,    setSearch]    = useState('');
  const [modal,     setModal]     = useState(false);
  const [editing,   setEditing]   = useState(null);
  const [form,      setForm]      = useState(EMPTY);
  const [saving,    setSaving]    = useState(false);
  const [delConfirm, setDelConfirm] = useState(null);

  const fetchStudents = async () => {
    try {
      const res = await api.get(`/students${search ? `?search=${encodeURIComponent(search)}` : ''}`);
      setStudents(res.data);
    } catch {
      toast.error('Failed to load students.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchStudents(); }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchStudents();
  };

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY);
    setModal(true);
  };

  const openEdit = (student) => {
    setEditing(student);
    setForm({
      name:      student.name,
      username:  student.username,
      email:     student.email || '',
      password:  '',
      studentId: student.studentId || '',
      section:   student.section || '',
    });
    setModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name || !form.username) {
      toast.error('Name and username are required.');
      return;
    }
    if (!editing && !form.password) {
      toast.error('Password is required for new student.');
      return;
    }
    if (form.password && form.password.length < 6) {
      toast.error('Password must be at least 6 characters.');
      return;
    }

    setSaving(true);
    try {
      const payload = { ...form };
      if (!payload.password) delete payload.password;

      if (editing) {
        await api.put(`/students/${editing._id}`, payload);
        toast.success('Student updated!');
      } else {
        await api.post('/students', payload);
        toast.success('Student registered!');
      }
      setModal(false);
      fetchStudents();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save student.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/students/${id}`);
      toast.success('Student deleted.');
      fetchStudents();
    } catch {
      toast.error('Failed to delete student.');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Students</h1>
          <button onClick={openCreate} className="btn-primary">+ Add Student</button>
        </div>

        {/* Search */}
        <form onSubmit={handleSearch} className="flex gap-2 mb-6">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, username, or ID..."
            className="input-field max-w-sm"
          />
          <button type="submit" className="btn-secondary">Search</button>
          {search && (
            <button type="button" onClick={() => { setSearch(''); fetchStudents(); }}
              className="btn-secondary">Clear</button>
          )}
        </form>

        {/* Table */}
        {loading ? (
          <div className="text-center py-20 text-gray-400">Loading...</div>
        ) : students.length === 0 ? (
          <div className="card text-center py-16 text-gray-400">
            <p className="text-4xl mb-3">🎓</p>
            <p>No students found. Register your first student!</p>
          </div>
        ) : (
          <div className="card overflow-hidden p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-100">
                  <tr>
                    {['Name', 'Username', 'Student ID', 'Section', 'Email', 'Status', 'Actions'].map(h => (
                      <th key={h} className="text-left py-3 px-4 font-semibold text-gray-600">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {students.map((s) => (
                    <tr key={s._id} className="border-b border-gray-50 hover:bg-gray-50">
                      <td className="py-3 px-4 font-medium text-gray-900">{s.name}</td>
                      <td className="py-3 px-4 text-gray-600">{s.username}</td>
                      <td className="py-3 px-4 text-gray-600">{s.studentId || '—'}</td>
                      <td className="py-3 px-4 text-gray-600">{s.section || '—'}</td>
                      <td className="py-3 px-4 text-gray-500">{s.email || '—'}</td>
                      <td className="py-3 px-4">
                        <span className={s.isActive ? 'badge-green' : 'badge-red'}>
                          {s.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex gap-2">
                          <button onClick={() => openEdit(s)}
                            className="text-xs btn-secondary py-1 px-2">Edit</button>
                          <button onClick={() => setDelConfirm(s._id)}
                            className="text-xs bg-red-50 hover:bg-red-100 text-red-600 py-1 px-2 rounded-lg transition-colors">Delete</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

      {/* Create/Edit Modal */}
      <Modal isOpen={modal} onClose={() => setModal(false)}
        title={editing ? 'Edit Student' : 'Register Student'} size="md">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Full Name *</label>
              <input value={form.name} onChange={(e) => setForm({...form, name: e.target.value})}
                placeholder="Student full name" className="input-field" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Username * {editing && <span className="text-gray-400">(cannot change)</span>}
              </label>
              <input value={form.username}
                onChange={(e) => !editing && setForm({...form, username: e.target.value})}
                placeholder="login username" className="input-field"
                disabled={!!editing} required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Student ID</label>
              <input value={form.studentId} onChange={(e) => setForm({...form, studentId: e.target.value})}
                placeholder="e.g. STU001" className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Section / Class</label>
              <input value={form.section} onChange={(e) => setForm({...form, section: e.target.value})}
                placeholder="e.g. Section A" className="input-field" />
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input type="email" value={form.email} onChange={(e) => setForm({...form, email: e.target.value})}
                placeholder="student@school.com" className="input-field" />
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Password {editing ? '(leave blank to keep current)' : '*'}
              </label>
              <input type="password" value={form.password}
                onChange={(e) => setForm({...form, password: e.target.value})}
                placeholder={editing ? 'Enter new password to change' : 'Min 6 characters'}
                className="input-field" />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setModal(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : editing ? 'Update Student' : 'Register Student'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={!!delConfirm}
        onClose={() => setDelConfirm(null)}
        onConfirm={() => handleDelete(delConfirm)}
        title="Delete Student"
        message="Are you sure you want to delete this student? Their results will remain."
      />
    </div>
  );
}
