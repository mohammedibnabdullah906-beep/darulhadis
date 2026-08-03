/**
 * Question.js - Mongoose model for Exam Questions
 * Supports: multiple-choice, true/false, short-answer
 */

const mongoose = require('mongoose');

const QuestionSchema = new mongoose.Schema(
  {
    exam: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Exam',
      required: true,
    },
    questionText: {
      type: String,
      required: [true, 'Question text is required'],
      trim: true,
    },
    questionType: {
      type: String,
      enum: ['multiple-choice', 'true-false', 'short-answer'],
      required: [true, 'Question type is required'],
    },
    // For multiple-choice: array of option strings
    options: [
      {
        type: String,
        trim: true,
      },
    ],
    // For multiple-choice: index of correct option (0-based)
    // For true-false: "true" or "false"
    // For short-answer: the expected answer string
    correctAnswer: {
      type: String,
      default: '',
    },
    marks: {
      type: Number,
      required: [true, 'Marks is required'],
      min: [0, 'Marks cannot be negative'],
      default: 1,
    },
    order: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Question', QuestionSchema);
