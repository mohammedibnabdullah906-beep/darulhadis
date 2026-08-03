/**
 * question.controller.js - CRUD for Questions within an Exam
 */

const Question = require('../models/Question');
const Exam     = require('../models/Exam');

/**
 * GET /api/questions/exam/:examId
 * Get all questions for an exam
 */
const getQuestionsByExam = async (req, res) => {
  try {
    const exam = await Exam.findById(req.params.examId);
    if (!exam) return res.status(404).json({ message: 'Exam not found.' });

    const questions = await Question.find({ exam: req.params.examId }).sort({ order: 1 });

    // For students: strip the correct answer before sending
    if (req.user.role === 'student') {
      const sanitized = questions.map((q) => ({
        _id:          q._id,
        questionText: q.questionText,
        questionType: q.questionType,
        options:      q.options,
        marks:        q.marks,
        order:        q.order,
        // correctAnswer is NOT included for students
      }));
      return res.json(sanitized);
    }

    res.json(questions);
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
};

/**
 * POST /api/questions
 * Teacher: add a question to an exam
 */
const createQuestion = async (req, res) => {
  try {
    const { examId, questionText, questionType, options, correctAnswer, marks, order } = req.body;

    if (!examId || !questionText || !questionType) {
      return res.status(400).json({ message: 'examId, questionText, and questionType are required.' });
    }

    // Validate options for multiple-choice
    if (questionType === 'multiple-choice' && (!options || options.length < 2)) {
      return res.status(400).json({ message: 'Multiple choice questions need at least 2 options.' });
    }

    const question = await Question.create({
      exam:         examId,
      questionText,
      questionType,
      options:       options || [],
      correctAnswer: correctAnswer || '',
      marks:         marks || 1,
      order:         order || 0,
    });

    res.status(201).json(question);
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
};

/**
 * PUT /api/questions/:id
 * Teacher: update a question
 */
const updateQuestion = async (req, res) => {
  try {
    const question = await Question.findById(req.params.id);
    if (!question) return res.status(404).json({ message: 'Question not found.' });

    const fields = ['questionText', 'questionType', 'options', 'correctAnswer', 'marks', 'order'];
    fields.forEach((f) => {
      if (req.body[f] !== undefined) question[f] = req.body[f];
    });

    await question.save();
    res.json(question);
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
};

/**
 * DELETE /api/questions/:id
 * Teacher: delete a question
 */
const deleteQuestion = async (req, res) => {
  try {
    const question = await Question.findById(req.params.id);
    if (!question) return res.status(404).json({ message: 'Question not found.' });

    await question.deleteOne();
    res.json({ message: 'Question deleted successfully.' });
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
};

module.exports = { getQuestionsByExam, createQuestion, updateQuestion, deleteQuestion };
