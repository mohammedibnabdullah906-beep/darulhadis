/**
 * auth.controller.js - Handles login and registration for teachers and students
 */

const jwt  = require('jsonwebtoken');
const User = require('../models/User');

/**
 * Generate a signed JWT token for the given user ID
 */
const generateToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

/**
 * POST /api/auth/login
 * Body: { username, password }
 * Works for both teachers and students
 */
const login = async (req, res) => {
  try {
    const { username, password } = req.body;

    // Validate input
    if (!username || !password) {
      return res.status(400).json({ message: 'Username and password are required.' });
    }

    // Find user and include password field (select: false by default)
    const user = await User.findOne({ username: username.toLowerCase() }).select('+password');

    if (!user) {
      return res.status(401).json({ message: 'Invalid username or password.' });
    }

    if (!user.isActive) {
      return res.status(403).json({ message: 'Your account has been deactivated.' });
    }

    // Compare passwords
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid username or password.' });
    }

    // Generate token
    const token = generateToken(user._id);

    // Return user info (without password)
    res.json({
      token,
      user: {
        id:        user._id,
        name:      user.name,
        username:  user.username,
        email:     user.email,
        role:      user.role,
        studentId: user.studentId,
        section:   user.section,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error during login.' });
  }
};

/**
 * GET /api/auth/me
 * Returns the currently authenticated user's profile
 */
const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    res.json({
      id:        user._id,
      name:      user.name,
      username:  user.username,
      email:     user.email,
      role:      user.role,
      studentId: user.studentId,
      section:   user.section,
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error.' });
  }
};

/**
 * POST /api/auth/seed-teacher
 * Creates the default teacher account (only if no teacher exists)
 * Used for initial setup
 */
const seedTeacher = async (req, res) => {
  try {
    const existingTeacher = await User.findOne({ role: 'teacher' });
    if (existingTeacher) {
      // Let caller know credentials
      return res.status(200).json({
        message:  'Teacher account already exists.',
        username: existingTeacher.username,
        password: '(use the password you set)',
      });
    }

    // Create using User.create so the pre-save bcrypt hook runs
    const teacher = await User.create({
      name:     'Admin Teacher',
      username: 'teacher',
      email:    'teacher@school.com',
      password: 'teacher123',
      role:     'teacher',
    });

    res.status(201).json({
      message:  'Teacher account created successfully.',
      username: teacher.username,
      password: 'teacher123',
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
};

/**
 * Ensures the default teacher exists (used on server startup in production)
 */
const ensureDefaultTeacher = async () => {
  const existingTeacher = await User.findOne({ role: 'teacher' });
  if (existingTeacher) return existingTeacher;

  const teacher = await User.create({
    name:     'Admin Teacher',
    username: 'teacher',
    email:    'teacher@school.com',
    password: 'teacher123',
    role:     'teacher',
  });

  console.log('✅ Default teacher account created (teacher / teacher123)');
  return teacher;
};

module.exports = { login, getMe, seedTeacher, ensureDefaultTeacher };
