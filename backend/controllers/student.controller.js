/**
 * student.controller.js - Teacher manages student accounts
 */

const User = require('../models/User');

/**
 * GET /api/students
 * Teacher: get all students
 */
const getStudents = async (req, res) => {
  try {
    const { search, section } = req.query;
    const filter = { role: 'student' };

    if (search) {
      filter.$or = [
        { name:      { $regex: search, $options: 'i' } },
        { username:  { $regex: search, $options: 'i' } },
        { studentId: { $regex: search, $options: 'i' } },
      ];
    }
    if (section) {
      filter.section = { $regex: section, $options: 'i' };
    }

    const students = await User.find(filter).sort({ createdAt: -1 });
    res.json(students);
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
};

/**
 * POST /api/students
 * Teacher: register a new student
 */
const createStudent = async (req, res) => {
  try {
    const { name, username, email, password, studentId, section } = req.body;

    // Validate required fields
    if (!name || !username || !password) {
      return res.status(400).json({ message: 'Name, username, and password are required.' });
    }

    // Check if username is taken
    const existing = await User.findOne({ username: username.toLowerCase() });
    if (existing) {
      return res.status(400).json({ message: 'Username already taken.' });
    }

    const student = await User.create({
      name,
      username: username.toLowerCase(),
      email:    email || '',
      password,
      studentId: studentId || '',
      section:   section || '',
      role: 'student',
    });

    res.status(201).json({
      id:        student._id,
      name:      student.name,
      username:  student.username,
      email:     student.email,
      studentId: student.studentId,
      section:   student.section,
      role:      student.role,
      isActive:  student.isActive,
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
};

/**
 * PUT /api/students/:id
 * Teacher: update student info
 */
const updateStudent = async (req, res) => {
  try {
    const { name, email, studentId, section, password, isActive } = req.body;
    const student = await User.findById(req.params.id);

    if (!student || student.role !== 'student') {
      return res.status(404).json({ message: 'Student not found.' });
    }

    if (name)      student.name      = name;
    if (email)     student.email     = email;
    if (studentId !== undefined) student.studentId = studentId;
    if (section !== undefined)   student.section   = section;
    if (isActive !== undefined)  student.isActive  = isActive;

    // Only update password if provided
    if (password && password.length >= 6) {
      student.password = password;
    }

    await student.save();

    res.json({
      id:        student._id,
      name:      student.name,
      username:  student.username,
      email:     student.email,
      studentId: student.studentId,
      section:   student.section,
      isActive:  student.isActive,
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
};

/**
 * DELETE /api/students/:id
 * Teacher: delete a student
 */
const deleteStudent = async (req, res) => {
  try {
    const student = await User.findById(req.params.id);

    if (!student || student.role !== 'student') {
      return res.status(404).json({ message: 'Student not found.' });
    }

    await student.deleteOne();
    res.json({ message: 'Student deleted successfully.' });
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
};

module.exports = { getStudents, createStudent, updateStudent, deleteStudent };
