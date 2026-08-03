/**
 * Result.js - Stores a student's answers and score for a given exam
 */

const mongoose = require('mongoose');

const AnswerSchema = new mongoose.Schema({
  question:     { type: mongoose.Schema.Types.ObjectId, ref: 'Question', required: true },
  givenAnswer:  { type: String, default: '' },
  isCorrect:    { type: Boolean, default: false },
  marksAwarded: { type: Number, default: 0 },
});

const ResultSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    exam: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Exam',
      required: true,
    },
    answers: [AnswerSchema],
    totalScore: {
      type: Number,
      default: 0,
    },
    percentage: {
      type: Number,
      default: 0,
    },
    passed: {
      type: Boolean,
      default: false,
    },
    submittedAt: {
      type: Date,
      default: Date.now,
    },
    timeTaken: {
      type: Number, // seconds taken
      default: 0,
    },
    autoSubmitted: {
      type: Boolean,
      default: false, // true if timer ran out
    },
  },
  { timestamps: true }
);

// Ensure a student can only have one result per exam
ResultSchema.index({ student: 1, exam: 1 }, { unique: true });

module.exports = mongoose.model('Result', ResultSchema);
