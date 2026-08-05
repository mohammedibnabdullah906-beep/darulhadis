/**
 * server.js - Main entry point for the Online Exam System backend
 * Sets up Express, Socket.io, MongoDB connection, and all routes
 */

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config();

// Fallback secrets in case env vars are missing on Render
if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = 'darulhadis_exam_secret_2024';
}
if (!process.env.JWT_EXPIRES_IN) {
  process.env.JWT_EXPIRES_IN = '7d';
}

const app = express();
const httpServer = http.createServer(app);

// Allow localhost + Vercel in CORS
const allowedOrigins = [
  'http://localhost:3000',
  'http://localhost:3001',
  'https://darulhadis.vercel.app',
  'https://darulhadis-git-main-darulhadis.vercel.app',
];

// Also add CLIENT_URL from env if set
if (process.env.CLIENT_URL) {
  process.env.CLIENT_URL.split(',').forEach((url) => {
    const trimmed = url.trim();
    if (trimmed && !allowedOrigins.includes(trimmed)) {
      allowedOrigins.push(trimmed);
    }
  });
}

const corsOptions = {
  origin: true,      // reflect the request origin - allows all origins
  credentials: true,
};

// ─── Socket.io Setup ──────────────────────────────────────────────────────────
const io = new Server(httpServer, {
  cors: {
    origin: true,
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
const MONGODB_URI = process.env.MONGODB_URI
  || 'mongodb+srv://mohammedibnabdullah906_db_user:ozf4S5TT0m07C0Ui@darulhadis.tw9at8o.mongodb.net/online_exam_db?retryWrites=true&w=majority&appName=darulhadis';

mongoose
  .connect(MONGODB_URI)
  .then(() => {
    console.log('✅ MongoDB connected successfully');
    httpServer.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
      console.log(`🌐 Allowed origins: ${allowedOrigins.join(', ')}`);

      // ─── Self-ping every 14 minutes to prevent Render free tier sleep ────
      // Render free tier sleeps after 15 min of inactivity - this prevents it
      const SELF_URL = process.env.RENDER_EXTERNAL_URL
        || `http://localhost:${PORT}`;

      setInterval(async () => {
        try {
          const https = SELF_URL.startsWith('https') ? require('https') : require('http');
          https.get(`${SELF_URL}/api/health`, (res) => {
            console.log(`🏓 Self-ping OK [${new Date().toLocaleTimeString()}] status: ${res.statusCode}`);
          }).on('error', (e) => {
            console.log(`🏓 Self-ping failed: ${e.message}`);
          });
        } catch (e) {
          console.log('Self-ping error:', e.message);
        }
      }, 14 * 60 * 1000); // every 14 minutes

      console.log('⏰ Self-ping started (every 14 min) - server will stay awake!');
    });
  })
  .catch((err) => {
    console.error('❌ MongoDB connection error:', err.message);
    process.exit(1);
  });

module.exports = { app, io };
