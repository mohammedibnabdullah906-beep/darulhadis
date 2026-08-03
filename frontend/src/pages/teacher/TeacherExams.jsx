/**
 * TeacherExams.jsx - List of exams with create/edit/delete + question management
 */

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar          from '../../components/Navbar';
import Modal           from '../../components/Modal';
import ConfirmDialog   from '../../components/ConfirmDialog';
import api             from '../../api/axios';
import toast           from 'react-hot-toast';

const EMPTY_EXAM = {
  title: '', subject: '', description: '',
  duration: 60, totalMarks: 100, passingMarks: 40,
  isActive: true, showResultToStudent: true,
};

export default function TeacherExams() {
  const navigate = useNavigate();
  const [exams,    setExams]    = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [modal,    setModal]    = useState(false);
  const [editing,  setEditing]  = useState(null);    // exam being edited
  const [form,     setForm]     = useState(EMPTY_EXAM);
  const [saving,   setSaving]   = useState(false);
  const [delConfirm, setDelConfirm] = useState(null); // exam id to delete

  const fetchExams = async () => {
    try {
      const res = await api.get('/exams');
      setExams(res.data);
    } catch (err) {
      toast.error('Failed to load exams.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchExams(); }, []);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_EXAM);
    setModal(true);
  };

  const openEdit = (exam) => {
    setEditing(exam);
    setForm({
      title:               exam.title,
      subject:             exam.subject,
      description:         exam.description || '',
      duration:            exam.duration,
      totalMarks:          exam.totalMarks,
      passingMarks:        exam.passingMarks,
      isActive:            exam.isActive,
      showResultToStudent: exam.showResultToStudent,
    });
    setModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.title || !form.subject || !form.duration || !form.totalMarks) {
      toast.error('Please fill all required fields.');
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/exams/${editing._id}`, form);
        toast.success('Exam updated!');
      } else {
        await api.post('/exams', form);
        toast.success('Exam created!');
      }
      setModal(false);
      fetchExams();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save exam.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/exams/${id}`);
      toast.success('Exam deleted.');
      fetchExams();
    } catch (err) {
      toast.error('Failed to delete exam.');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Exams</h1>
          <button onClick={openCreate} className="btn-primary">+ Create Exam</button>
        </div>

        {loading ? (
          <div className="text-center py-20 text-gray-400">Loading...</div>
        ) : exams.length === 0 ? (
          <div className="card text-center py-16 text-gray-400">
            <p className="text-4xl mb-3">📋</p>
            <p className="font-medium">No exams yet. Create your first exam!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {exams.map((exam) => (
              <div key={exam._id} className="card hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-bold text-gray-900 text-lg">{exam.title}</h3>
                    <p className="text-sm text-gray-500">{exam.subject}</p>
                  </div>
                  <span className={exam.isActive ? 'badge-green' : 'badge-gray'}>
                    {exam.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 mb-4 text-sm">
                  <div className="bg-gray-50 rounded-lg p-2 text-center">
                    <p className="text-gray-500 text-xs">Duration</p>
                    <p className="font-semibold">{exam.duration} min</p>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-2 text-center">
                    <p className="text-gray-500 text-xs">Total Marks</p>
                    <p className="font-semibold">{exam.totalMarks}</p>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => navigate(`/teacher/exams/${exam._id}`)}
                    className="flex-1 btn-primary text-sm py-1.5"
                  >
                    📝 Questions
                  </button>
                  <button onClick={() => openEdit(exam)}
                    className="btn-secondary text-sm py-1.5 px-3">✏️</button>
                  <button onClick={() => setDelConfirm(exam._id)}
                    className="bg-red-50 hover:bg-red-100 text-red-600 text-sm py-1.5 px-3 rounded-lg transition-colors">🗑️</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Create/Edit Modal */}
      <Modal isOpen={modal} onClose={() => setModal(false)} title={editing ? 'Edit Exam' : 'Create New Exam'} size="md">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Exam Title *</label>
              <input value={form.title} onChange={(e) => setForm({...form, title: e.target.value})}
                placeholder="e.g. Midterm Exam" className="input-field" required />
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Subject *</label>
              <input value={form.subject} onChange={(e) => setForm({...form, subject: e.target.value})}
                placeholder="e.g. Mathematics" className="input-field" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Duration (minutes) *</label>
              <input type="number" min="1" value={form.duration}
                onChange={(e) => setForm({...form, duration: Number(e.target.value)})}
                className="input-field" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Total Marks *</label>
              <input type="number" min="1" value={form.totalMarks}
                onChange={(e) => setForm({...form, totalMarks: Number(e.target.value)})}
                className="input-field" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Passing Marks</label>
              <input type="number" min="0" value={form.passingMarks}
                onChange={(e) => setForm({...form, passingMarks: Number(e.target.value)})}
                className="input-field" />
            </div>
            <div className="flex flex-col gap-3 justify-center">
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" checked={form.isActive}
                  onChange={(e) => setForm({...form, isActive: e.target.checked})}
                  className="rounded" />
                <span>Active (students can take it)</span>
              </label>
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" checked={form.showResultToStudent}
                  onChange={(e) => setForm({...form, showResultToStudent: e.target.checked})}
                  className="rounded" />
                <span>Show result to student</span>
              </label>
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <textarea value={form.description} onChange={(e) => setForm({...form, description: e.target.value})}
                rows={2} placeholder="Optional description..." className="input-field resize-none" />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setModal(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : editing ? 'Update Exam' : 'Create Exam'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={!!delConfirm}
        onClose={() => setDelConfirm(null)}
        onConfirm={() => handleDelete(delConfirm)}
        title="Delete Exam"
        message="Are you sure? This will also delete all questions for this exam."
      />
    </div>
  );
}
