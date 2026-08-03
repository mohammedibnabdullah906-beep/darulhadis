/**
 * ExamEditor.jsx - Manage questions for a specific exam
 * Supports multiple-choice, true/false, short-answer
 */

import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Navbar        from '../../components/Navbar';
import Modal         from '../../components/Modal';
import ConfirmDialog from '../../components/ConfirmDialog';
import api           from '../../api/axios';
import toast         from 'react-hot-toast';

const EMPTY_Q = {
  questionText: '',
  questionType: 'multiple-choice',
  options: ['', '', '', ''],
  correctAnswer: '',
  marks: 1,
};

const TYPE_LABELS = {
  'multiple-choice': 'Multiple Choice',
  'true-false':      'True / False',
  'short-answer':    'Short Answer',
};

export default function ExamEditor() {
  const { id }   = useParams();
  const navigate = useNavigate();

  const [exam,      setExam]      = useState(null);
  const [questions, setQuestions] = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [modal,     setModal]     = useState(false);
  const [editingQ,  setEditingQ]  = useState(null);
  const [form,      setForm]      = useState(EMPTY_Q);
  const [saving,    setSaving]    = useState(false);
  const [delConfirm, setDelConfirm] = useState(null);

  const fetchData = async () => {
    try {
      const [examRes, qRes] = await Promise.all([
        api.get(`/exams/${id}`),
        api.get(`/questions/exam/${id}`),
      ]);
      setExam(examRes.data);
      setQuestions(qRes.data);
    } catch (err) {
      toast.error('Failed to load exam data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [id]);

  const openCreate = () => {
    setEditingQ(null);
    setForm({ ...EMPTY_Q, options: ['', '', '', ''] });
    setModal(true);
  };

  const openEdit = (q) => {
    setEditingQ(q);
    setForm({
      questionText: q.questionText,
      questionType: q.questionType,
      options:      q.options?.length ? [...q.options] : ['', '', '', ''],
      correctAnswer: q.correctAnswer || '',
      marks:        q.marks,
    });
    setModal(true);
  };

  // Sync options count when type changes
  const handleTypeChange = (type) => {
    let opts = form.options;
    if (type === 'true-false') {
      opts = ['True', 'False'];
    } else if (type === 'multiple-choice' && opts.length < 2) {
      opts = ['', '', '', ''];
    }
    setForm({ ...form, questionType: type, options: opts, correctAnswer: '' });
  };

  const handleOptionChange = (idx, val) => {
    const opts = [...form.options];
    opts[idx] = val;
    setForm({ ...form, options: opts });
  };

  const addOption = () => {
    if (form.options.length < 6) setForm({ ...form, options: [...form.options, ''] });
  };

  const removeOption = (idx) => {
    if (form.options.length <= 2) return;
    const opts = form.options.filter((_, i) => i !== idx);
    setForm({ ...form, options: opts, correctAnswer: '' });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.questionText.trim()) {
      toast.error('Question text is required.');
      return;
    }
    if (form.questionType === 'multiple-choice') {
      const filledOpts = form.options.filter((o) => o.trim());
      if (filledOpts.length < 2) {
        toast.error('Provide at least 2 options.');
        return;
      }
      if (!form.correctAnswer) {
        toast.error('Select the correct answer.');
        return;
      }
    }
    if (form.questionType === 'true-false' && !form.correctAnswer) {
      toast.error('Select True or False as the correct answer.');
      return;
    }

    setSaving(true);
    try {
      if (editingQ) {
        await api.put(`/questions/${editingQ._id}`, form);
        toast.success('Question updated!');
      } else {
        await api.post('/questions', { ...form, examId: id, order: questions.length });
        toast.success('Question added!');
      }
      setModal(false);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save question.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (qId) => {
    try {
      await api.delete(`/questions/${qId}`);
      toast.success('Question deleted.');
      fetchData();
    } catch {
      toast.error('Failed to delete question.');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="text-center py-20 text-gray-400">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex items-center gap-4 mb-6">
          <button onClick={() => navigate('/teacher/exams')}
            className="text-gray-500 hover:text-gray-700 text-lg">← Back</button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{exam?.title}</h1>
            <p className="text-sm text-gray-500">{exam?.subject} • {exam?.duration} min • {exam?.totalMarks} marks</p>
          </div>
        </div>

        {/* Stats bar */}
        <div className="card mb-6 flex items-center justify-between">
          <div className="flex gap-6 text-sm">
            <span><strong className="text-gray-900">{questions.length}</strong> <span className="text-gray-500">Questions</span></span>
            <span>
              <strong className="text-gray-900">
                {questions.reduce((s, q) => s + q.marks, 0)}
              </strong>{' '}
              <span className="text-gray-500">/ {exam?.totalMarks} marks allocated</span>
            </span>
          </div>
          <button onClick={openCreate} className="btn-primary text-sm">+ Add Question</button>
        </div>

        {/* Question list */}
        {questions.length === 0 ? (
          <div className="card text-center py-16 text-gray-400">
            <p className="text-4xl mb-3">❓</p>
            <p>No questions yet. Add your first question!</p>
          </div>
        ) : (
          <div className="space-y-4">
            {questions.map((q, idx) => (
              <div key={q._id} className="card">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="w-7 h-7 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-xs font-bold flex-shrink-0">
                        {idx + 1}
                      </span>
                      <span className="badge-blue text-xs">{TYPE_LABELS[q.questionType]}</span>
                      <span className="text-xs text-gray-500">{q.marks} mark{q.marks !== 1 ? 's' : ''}</span>
                    </div>
                    <p className="font-medium text-gray-800 mb-3">{q.questionText}</p>

                    {/* Options */}
                    {q.questionType === 'multiple-choice' && (
                      <ul className="space-y-1">
                        {q.options.map((opt, i) => (
                          <li key={i}
                            className={`text-sm px-3 py-1.5 rounded-lg ${
                              opt === q.correctAnswer
                                ? 'bg-green-50 text-green-700 font-semibold'
                                : 'text-gray-600'
                            }`}>
                            {String.fromCharCode(65 + i)}. {opt}
                            {opt === q.correctAnswer && ' ✓'}
                          </li>
                        ))}
                      </ul>
                    )}
                    {q.questionType === 'true-false' && (
                      <p className="text-sm text-green-700 font-medium">
                        ✓ Correct: {q.correctAnswer}
                      </p>
                    )}
                    {q.questionType === 'short-answer' && q.correctAnswer && (
                      <p className="text-sm text-gray-500 italic">
                        Expected: "{q.correctAnswer}"
                      </p>
                    )}
                  </div>

                  <div className="flex gap-2 flex-shrink-0">
                    <button onClick={() => openEdit(q)}
                      className="btn-secondary text-sm py-1.5 px-3">✏️ Edit</button>
                    <button onClick={() => setDelConfirm(q._id)}
                      className="bg-red-50 hover:bg-red-100 text-red-600 text-sm py-1.5 px-3 rounded-lg transition-colors">🗑️</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Question Modal */}
      <Modal isOpen={modal} onClose={() => setModal(false)}
        title={editingQ ? 'Edit Question' : 'Add Question'} size="lg">
        <form onSubmit={handleSave} className="space-y-4">
          {/* Question type */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Question Type</label>
            <div className="flex gap-2">
              {Object.entries(TYPE_LABELS).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => handleTypeChange(val)}
                  className={`flex-1 py-2 rounded-lg text-sm font-medium border transition-colors ${
                    form.questionType === val
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Question text */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Question *</label>
            <textarea
              value={form.questionText}
              onChange={(e) => setForm({ ...form, questionText: e.target.value })}
              rows={3}
              placeholder="Enter question text..."
              className="input-field resize-none"
              required
            />
          </div>

          {/* Marks */}
          <div className="w-32">
            <label className="block text-sm font-medium text-gray-700 mb-1">Marks</label>
            <input
              type="number" min="0.5" step="0.5"
              value={form.marks}
              onChange={(e) => setForm({ ...form, marks: Number(e.target.value) })}
              className="input-field"
            />
          </div>

          {/* Multiple Choice options */}
          {form.questionType === 'multiple-choice' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Options <span className="text-gray-400">(click radio to mark correct)</span>
              </label>
              <div className="space-y-2">
                {form.options.map((opt, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="correctAnswer"
                      checked={form.correctAnswer === opt && opt !== ''}
                      onChange={() => setForm({ ...form, correctAnswer: opt })}
                      className="accent-blue-600"
                    />
                    <input
                      value={opt}
                      onChange={(e) => handleOptionChange(idx, e.target.value)}
                      placeholder={`Option ${String.fromCharCode(65 + idx)}`}
                      className="input-field flex-1"
                    />
                    {form.options.length > 2 && (
                      <button type="button" onClick={() => removeOption(idx)}
                        className="text-red-400 hover:text-red-600 text-lg leading-none">×</button>
                    )}
                  </div>
                ))}
              </div>
              {form.options.length < 6 && (
                <button type="button" onClick={addOption}
                  className="mt-2 text-sm text-blue-600 hover:text-blue-700 font-medium">
                  + Add Option
                </button>
              )}
            </div>
          )}

          {/* True/False */}
          {form.questionType === 'true-false' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Correct Answer</label>
              <div className="flex gap-4">
                {['True', 'False'].map((val) => (
                  <label key={val} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="tf"
                      value={val}
                      checked={form.correctAnswer === val}
                      onChange={() => setForm({ ...form, correctAnswer: val })}
                      className="accent-blue-600"
                    />
                    <span className="font-medium">{val}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Short Answer */}
          {form.questionType === 'short-answer' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Expected Answer <span className="text-gray-400">(for auto-grading)</span>
              </label>
              <input
                value={form.correctAnswer}
                onChange={(e) => setForm({ ...form, correctAnswer: e.target.value })}
                placeholder="Expected answer text..."
                className="input-field"
              />
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setModal(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : editingQ ? 'Update Question' : 'Add Question'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={!!delConfirm}
        onClose={() => setDelConfirm(null)}
        onConfirm={() => handleDelete(delConfirm)}
        title="Delete Question"
        message="Are you sure you want to delete this question?"
      />
    </div>
  );
}
