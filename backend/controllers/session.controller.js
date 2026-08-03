/**
 * session.controller.js - Manages live exam sessions (start, monitor, extra time)
 */

const ExamSession = require('../models/ExamSession');
const Exam        = require('../models/Exam');

/**
 * POST /api/sessions/start
 * Student: mark exam as started, create/update session
 * Body: { examId }
 */
const startSession = async (req, res) => {
  try {
    const { examId } = req.body;
    if (!examId) return res.status(400).json({ message: 'examId is required.' });

    const exam = await Exam.findById(examId);
    if (!exam) return res.status(404).json({ message: 'Exam not found.' });

    // Check if already submitted
    const existingSession = await ExamSession.findOne({
      student: req.user._id,
      exam:    examId,
    });

    if (existingSession && existingSession.status === 'submitted') {
      return res.status(400).json({ message: 'You have already submitted this exam.' });
    }

    // If session already in-progress, return it
    if (existingSession && existingSession.status === 'in-progress') {
      // Calculate remaining time based on elapsed
      const elapsed = Math.floor((Date.now() - existingSession.startedAt.getTime()) / 1000);
      const totalAllowed = existingSession.originalDuration + existingSession.extraTime;
      const remaining = Math.max(0, totalAllowed - elapsed);

      existingSession.remainingSeconds = remaining;
      await existingSession.save();

      return res.json({
        session:          existingSession,
        remainingSeconds: remaining,
        resumed:          true,
      });
    }

    // Create a new session
    const durationInSeconds = exam.duration * 60;
    const session = await ExamSession.findOneAndUpdate(
      { student: req.user._id, exam: examId },
      {
        status:           'in-progress',
        startedAt:        new Date(),
        originalDuration: durationInSeconds,
        extraTime:        0,
        remainingSeconds: durationInSeconds,
        lastHeartbeat:    new Date(),
      },
      { upsert: true, new: true }
    );

    // Notify teacher via socket
    const io = req.app.get('io');
    if (io) {
      io.to(`exam_${examId}`).emit('student_started', {
        studentId:        req.user._id,
        studentName:      req.user.name,
        examId,
        sessionId:        session._id,
        remainingSeconds: durationInSeconds,
      });
    }

    res.json({
      session,
      remainingSeconds: durationInSeconds,
      resumed: false,
    });
  } catch (error) {
    console.error('Start session error:', error);
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
};

/**
 * GET /api/sessions/exam/:examId
 * Teacher: get all active sessions for an exam (live monitoring)
 */
const getExamSessions = async (req, res) => {
  try {
    const sessions = await ExamSession.find({ exam: req.params.examId })
      .populate('student', 'name username studentId section')
      .sort({ startedAt: -1 });

    // Compute real remaining time for in-progress sessions
    const enriched = sessions.map((s) => {
      const obj = s.toObject();
      if (s.status === 'in-progress' && s.startedAt) {
        const elapsed = Math.floor((Date.now() - s.startedAt.getTime()) / 1000);
        const totalAllowed = s.originalDuration + s.extraTime;
        obj.remainingSeconds = Math.max(0, totalAllowed - elapsed);
      }
      return obj;
    });

    res.json(enriched);
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
};

/**
 * GET /api/sessions/all-exams
 * Teacher: get sessions across all exams they created
 */
const getAllSessions = async (req, res) => {
  try {
    const Exam = require('../models/Exam');
    const teacherExams = await Exam.find({ createdBy: req.user._id }).select('_id');
    const examIds = teacherExams.map((e) => e._id);

    const sessions = await ExamSession.find({ exam: { $in: examIds } })
      .populate('student', 'name username studentId section')
      .populate('exam',    'title subject duration')
      .sort({ startedAt: -1 });

    const enriched = sessions.map((s) => {
      const obj = s.toObject();
      if (s.status === 'in-progress' && s.startedAt) {
        const elapsed = Math.floor((Date.now() - s.startedAt.getTime()) / 1000);
        const totalAllowed = s.originalDuration + s.extraTime;
        obj.remainingSeconds = Math.max(0, totalAllowed - elapsed);
      }
      return obj;
    });

    res.json(enriched);
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
};

/**
 * POST /api/sessions/extra-time
 * Teacher: add extra time to one or all students in an exam
 * Body: { examId, extraMinutes, studentId (optional - if empty, applies to all) }
 */
const giveExtraTime = async (req, res) => {
  try {
    const { examId, extraMinutes, studentId } = req.body;

    if (!examId || !extraMinutes) {
      return res.status(400).json({ message: 'examId and extraMinutes are required.' });
    }

    const extraSeconds = extraMinutes * 60;
    const filter = { exam: examId, status: 'in-progress' };
    if (studentId) filter.student = studentId;

    // Update sessions in DB
    const sessions = await ExamSession.find(filter);
    const updatedSessions = [];

    for (const session of sessions) {
      session.extraTime += extraSeconds;
      await session.save();

      // Calculate new remaining time
      const elapsed = Math.floor((Date.now() - session.startedAt.getTime()) / 1000);
      const totalAllowed = session.originalDuration + session.extraTime;
      const remaining = Math.max(0, totalAllowed - elapsed);

      updatedSessions.push({
        sessionId:        session._id,
        studentId:        session.student,
        remainingSeconds: remaining,
        extraTimeAdded:   extraSeconds,
      });
    }

    // Emit real-time update to affected students
    const io = req.app.get('io');
    if (io) {
      for (const s of updatedSessions) {
        // Emit to individual student room
        io.to(`student_${s.studentId}`).emit('extra_time_granted', {
          extraSeconds:     extraSeconds,
          remainingSeconds: s.remainingSeconds,
          message:          `Teacher added ${extraMinutes} extra minute(s)!`,
        });
      }

      // Notify teacher room
      io.to(`exam_${examId}`).emit('extra_time_given', {
        examId,
        studentId:       studentId || 'all',
        extraMinutes,
        updatedSessions,
      });
    }

    res.json({
      message:         `Extra ${extraMinutes} minute(s) added successfully.`,
      affectedCount:   sessions.length,
      updatedSessions,
    });
  } catch (error) {
    console.error('Extra time error:', error);
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
};

/**
 * POST /api/sessions/heartbeat
 * Student: periodic ping to update remaining time in DB
 * Body: { examId, remainingSeconds }
 */
const heartbeat = async (req, res) => {
  try {
    const { examId, remainingSeconds } = req.body;

    await ExamSession.findOneAndUpdate(
      { student: req.user._id, exam: examId, status: 'in-progress' },
      { remainingSeconds, lastHeartbeat: new Date() }
    );

    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ message: 'Server error.' });
  }
};


/**
 * GET /api/sessions/my-submitted
 * Student: returns array of exam IDs they have already submitted
 */
const getMySubmitted = async (req, res) => {
  try {
    const sessions = await ExamSession.find({
      student: req.user._id,
      status:  'submitted',
    }).select('exam');

    const examIds = sessions.map((s) => s.exam.toString());
    res.json(examIds);
  } catch (error) {
    res.status(500).json({ message: 'Server error.' });
  }
};

// Re-export with new function added
module.exports = { startSession, getExamSessions, getAllSessions, giveExtraTime, heartbeat, getMySubmitted };

