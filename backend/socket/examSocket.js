/**
 * examSocket.js - Socket.io event handlers for real-time exam monitoring
 *
 * Rooms used:
 *  - exam_{examId}     : Teacher watches this room for student activity
 *  - student_{userId}  : Per-student room for receiving extra-time updates
 */

const jwt         = require('jsonwebtoken');
const User        = require('../models/User');
const ExamSession = require('../models/ExamSession');

module.exports = (io) => {
  // Middleware: verify JWT token on socket connection
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error('Authentication token missing'));

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user    = await User.findById(decoded.id).select('-password');
      if (!user) return next(new Error('User not found'));

      socket.user = user;
      next();
    } catch (err) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`🔌 Socket connected: ${socket.user.name} (${socket.user.role}) [${socket.id}]`);

    // ── Student joins their personal room ────────────────────────────────────
    socket.join(`student_${socket.user._id}`);

    // ── Teacher joins exam room to monitor ───────────────────────────────────
    socket.on('teacher_join_exam', ({ examId }) => {
      if (socket.user.role === 'teacher') {
        socket.join(`exam_${examId}`);
        console.log(`👨‍🏫 Teacher ${socket.user.name} joined exam room: ${examId}`);
      }
    });

    // ── Student joins exam room ───────────────────────────────────────────────
    socket.on('student_join_exam', ({ examId }) => {
      if (socket.user.role === 'student') {
        socket.join(`exam_${examId}`);
        console.log(`🎓 Student ${socket.user.name} joined exam room: ${examId}`);
      }
    });

    // ── Student leaves exam room ─────────────────────────────────────────────
    socket.on('student_leave_exam', ({ examId }) => {
      socket.leave(`exam_${examId}`);
    });

    // ── Timer sync: student sends remaining time ──────────────────────────────
    socket.on('timer_update', async ({ examId, remainingSeconds }) => {
      if (socket.user.role !== 'student') return;

      // Broadcast to teacher room
      io.to(`exam_${examId}`).emit('student_timer_update', {
        studentId:        socket.user._id,
        studentName:      socket.user.name,
        examId,
        remainingSeconds,
      });
    });

    // ── Disconnection ─────────────────────────────────────────────────────────
    socket.on('disconnect', (reason) => {
      console.log(`🔌 Socket disconnected: ${socket.user.name} - ${reason}`);
    });
  });
};
