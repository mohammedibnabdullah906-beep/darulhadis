/**
 * result.controller.js - Submit exam answers, auto-grade, view results
 */

const Result      = require('../models/Result');
const Question    = require('../models/Question');
const Exam        = require('../models/Exam');
const ExamSession = require('../models/ExamSession');

/**
 * POST /api/results/submit
 * Student: submit exam answers
 * Body: { examId, answers: [{ questionId, givenAnswer }], timeTaken, autoSubmitted }
 */
const submitExam = async (req, res) => {
  try {
    const { examId, answers, timeTaken, autoSubmitted } = req.body;

    if (!examId || !answers) {
      return res.status(400).json({ message: 'examId and answers are required.' });
    }

    // Check if already submitted
    const existing = await Result.findOne({ student: req.user._id, exam: examId });
    if (existing) {
      return res.status(400).json({ message: 'You have already submitted this exam.' });
    }

    // Get all questions with correct answers
    const questions = await Question.find({ exam: examId });
    const exam      = await Exam.findById(examId);

    if (!exam) return res.status(404).json({ message: 'Exam not found.' });

    // Grade the answers
    let totalScore = 0;
    const gradedAnswers = answers.map((ans) => {
      const question = questions.find((q) => q._id.toString() === ans.questionId);
      if (!question) return null;

      let isCorrect    = false;
      let marksAwarded = 0;

      if (question.questionType === 'multiple-choice' || question.questionType === 'true-false') {
        // Case-insensitive comparison
        isCorrect = ans.givenAnswer?.toLowerCase().trim() === question.correctAnswer?.toLowerCase().trim();
      } else if (question.questionType === 'short-answer') {
        // Flexible matching for short answers
        isCorrect = ans.givenAnswer?.toLowerCase().trim() === question.correctAnswer?.toLowerCase().trim();
      }

      if (isCorrect) {
        marksAwarded = question.marks;
        totalScore += marksAwarded;
      }

      return {
        question:     question._id,
        givenAnswer:  ans.givenAnswer || '',
        isCorrect,
        marksAwarded,
      };
    }).filter(Boolean);

    // Calculate percentage
    const percentage = exam.totalMarks > 0
      ? Math.round((totalScore / exam.totalMarks) * 100)
      : 0;

    const passed = totalScore >= exam.passingMarks;

    // Save result
    const result = await Result.create({
      student:       req.user._id,
      exam:          examId,
      answers:       gradedAnswers,
      totalScore,
      percentage,
      passed,
      submittedAt:   new Date(),
      timeTaken:     timeTaken || 0,
      autoSubmitted: autoSubmitted || false,
    });

    // Update exam session status
    await ExamSession.findOneAndUpdate(
      { student: req.user._id, exam: examId },
      { status: 'submitted', submittedAt: new Date() }
    );

    // Emit socket event to notify teacher
    const io = req.app.get('io');
    if (io) {
      io.to(`exam_${examId}`).emit('student_submitted', {
        studentId: req.user._id,
        examId,
        name:      req.user.name,
      });
    }

    res.status(201).json({
      message:     'Exam submitted successfully.',
      totalScore,
      percentage,
      passed,
      totalMarks:  exam.totalMarks,
    });
  } catch (error) {
    console.error('Submit exam error:', error);
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
};

/**
 * GET /api/results
 * Teacher: get all results (optionally filtered)
 * Query params: examId, studentName
 */
const getAllResults = async (req, res) => {
  try {
    const { examId, search } = req.query;
    const filter = {};

    if (examId) filter.exam = examId;

    let results = await Result.find(filter)
      .populate('student', 'name username studentId section')
      .populate('exam',    'title subject totalMarks passingMarks')
      .sort({ submittedAt: -1 });

    // Filter by student name/username/ID if search provided
    if (search) {
      const s = search.toLowerCase();
      results = results.filter((r) =>
        r.student?.name?.toLowerCase().includes(s)     ||
        r.student?.username?.toLowerCase().includes(s) ||
        r.student?.studentId?.toLowerCase().includes(s)
      );
    }

    res.json(results);
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
};

/**
 * GET /api/results/my/:examId
 * Student: get own result for a specific exam
 */
const getMyResult = async (req, res) => {
  try {
    const result = await Result.findOne({
      student: req.user._id,
      exam:    req.params.examId,
    })
      .populate('exam',    'title subject totalMarks passingMarks showResultToStudent')
      .populate('answers.question', 'questionText questionType options correctAnswer marks');

    if (!result) {
      return res.status(404).json({ message: 'Result not found.' });
    }

    // Check if teacher allows showing result
    if (!result.exam.showResultToStudent) {
      return res.status(403).json({ message: 'Results are not available yet.' });
    }

    res.json(result);
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
};

module.exports = { submitExam, getAllResults, getMyResult };
