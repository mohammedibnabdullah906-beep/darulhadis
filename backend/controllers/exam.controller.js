/**
 * exam.controller.js - CRUD for Exams
 */

const Exam     = require('../models/Exam');
const Question = require('../models/Question');

/**
 * GET /api/exams
 * Teacher: get all exams | Student: get exams assigned to them
 */
const getExams = async (req, res) => {
  try {
    let filter = {};

    if (req.user.role === 'teacher') {
      filter.createdBy = req.user._id;
    } else {
      // Students see exams assigned to them OR exams open to all
      filter.$or = [
        { assignedStudents: req.user._id },
        { assignedStudents: { $size: 0 } },
      ];
      filter.isActive = true;
    }

    const exams = await Exam.find(filter)
      .populate('createdBy', 'name username')
      .sort({ createdAt: -1 });

    res.json(exams);
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
};

/**
 * GET /api/exams/:id
 * Get a single exam by ID
 */
const getExamById = async (req, res) => {
  try {
    const exam = await Exam.findById(req.params.id).populate('createdBy', 'name');

    if (!exam) {
      return res.status(404).json({ message: 'Exam not found.' });
    }

    // Students can only see active exams
    if (req.user.role === 'student' && !exam.isActive) {
      return res.status(403).json({ message: 'This exam is not available.' });
    }

    res.json(exam);
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
};

/**
 * POST /api/exams
 * Teacher: create a new exam
 */
const createExam = async (req, res) => {
  try {
    const {
      title, subject, description, duration,
      totalMarks, passingMarks, assignedStudents,
      showResultToStudent, startTime, endTime,
    } = req.body;

    if (!title || !subject || !duration || !totalMarks) {
      return res.status(400).json({ message: 'Title, subject, duration, and total marks are required.' });
    }

    const exam = await Exam.create({
      title,
      subject,
      description: description || '',
      duration,
      totalMarks,
      passingMarks: passingMarks || 0,
      createdBy: req.user._id,
      assignedStudents: assignedStudents || [],
      showResultToStudent: showResultToStudent !== undefined ? showResultToStudent : true,
      startTime: startTime || null,
      endTime:   endTime   || null,
    });

    res.status(201).json(exam);
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
};

/**
 * PUT /api/exams/:id
 * Teacher: update an exam
 */
const updateExam = async (req, res) => {
  try {
    const exam = await Exam.findById(req.params.id);

    if (!exam) {
      return res.status(404).json({ message: 'Exam not found.' });
    }

    // Ensure only the creator can edit
    if (exam.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to edit this exam.' });
    }

    const fields = [
      'title', 'subject', 'description', 'duration', 'totalMarks',
      'passingMarks', 'assignedStudents', 'isActive',
      'showResultToStudent', 'startTime', 'endTime',
    ];
    fields.forEach((f) => {
      if (req.body[f] !== undefined) exam[f] = req.body[f];
    });

    await exam.save();
    res.json(exam);
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
};

/**
 * DELETE /api/exams/:id
 * Teacher: delete an exam and all its questions
 */
const deleteExam = async (req, res) => {
  try {
    const exam = await Exam.findById(req.params.id);

    if (!exam) {
      return res.status(404).json({ message: 'Exam not found.' });
    }

    if (exam.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to delete this exam.' });
    }

    // Delete all associated questions
    await Question.deleteMany({ exam: exam._id });
    await exam.deleteOne();

    res.json({ message: 'Exam and all its questions deleted successfully.' });
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
};

module.exports = { getExams, getExamById, createExam, updateExam, deleteExam };
