/**
 * ExamSession.js - Tracks live exam sessions for real-time monitoring
 * Records when a student starts, their remaining time, and submission status
 */

const mongoose = require('mongoose');

const ExamSessionSchema = new mongoose.Schema(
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
    status: {
      type: String,
      enum: ['not-started', 'in-progress', 'submitted'],
      default: 'not-started',
    },
    startedAt: {
      type: Date,
      default: null,
    },
    submittedAt: {
      type: Date,
      default: null,
    },
    // Original duration in seconds
    originalDuration: {
      type: Number,
      required: true,
    },
    // Extra time added by teacher (in seconds)
    extraTime: {
      type: Number,
      default: 0,
    },
    // Computed: total allowed seconds = originalDuration + extraTime
    // Remaining time stored for real-time tracking
    remainingSeconds: {
      type: Number,
      default: 0,
    },
    lastHeartbeat: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

// One session per student per exam
ExamSessionSchema.index({ student: 1, exam: 1 }, { unique: true });

module.exports = mongoose.model('ExamSession', ExamSessionSchema);
