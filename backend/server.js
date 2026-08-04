/**
 * server.js - Main entry point for the Online Exam System backend
 * Sets up Express, Socket.io, MongoDB connection, and all routes
 */

const dns = require('dns');
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config();

// mongodb+srv needs DNS SRV lookups; some local/ISP DNS servers refuse them on Windows
if (process.env.MONGODB_URI?.startsWith('mongodb+srv')) {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
}

const app = express();
const httpServer = http.createServer(app);

// Comma-separated list, e.g. https://myapp.vercel.app,https://myapp-git-main.vercel.app
const allowedOrigins = (
  process.env.CLIENT_URL ||
  'http://localhost:3000,https://darulhadis.vercel.app'
)
  .split(',')
  .map((url) => url.trim())
  .filter(Boolean);

const corsOptions = {
  origin(origin, callback) {
    // Allow server-to-server tools and same-origin requests with no Origin header
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
      return;
    }
    callback(null, false);
  },
  credentials: true,
};

// ─── Socket.io Setup ──────────────────────────────────────────────────────────
const io = new Server(httpServer, {
  cors: {
    origin: allowedOrigins,
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

// Make io accessible in routes via req.io
app.set('io', io);

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(cors(corsOptions));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ─── Routes ───────────────────────────────────────────────────────────────────
const authRoutes     = require('./routes/auth.routes');
const examRoutes     = require('./routes/exam.routes');
const questionRoutes = require('./routes/question.routes');
const studentRoutes  = require('./routes/student.routes');
const resultRoutes   = require('./routes/result.routes');
const sessionRoutes  = require('./routes/session.routes');

app.use('/api/auth',      authRoutes);
app.use('/api/exams',     examRoutes);
app.use('/api/questions', questionRoutes);
app.use('/api/students',  studentRoutes);
app.use('/api/results',   resultRoutes);
app.use('/api/sessions',  sessionRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Online Exam API is running' });
});

// ─── Socket.io Real-time Logic ────────────────────────────────────────────────
require('./socket/examSocket')(io);

// ─── MongoDB Connection ───────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/online_exam_db';

mongoose
  .connect(MONGODB_URI)
  .then(async () => {
    console.log('✅ MongoDB connected successfully');

    const { ensureDefaultTeacher } = require('./controllers/auth.controller');
    await ensureDefaultTeacher();

    httpServer.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
      console.log(`🌐 Client URL: ${process.env.CLIENT_URL || allowedOrigins.join(', ')}`);
    });
  })
  .catch((err) => {
    console.error('❌ MongoDB connection error:', err.message);
    process.exit(1);
  });

module.exports = { app, io };
