const express  = require('express');
const router   = express.Router();
const { getStudents, createStudent, updateStudent, deleteStudent } = require('../controllers/student.controller');
const { protect, restrictTo } = require('../middleware/auth.middleware');

router.use(protect);
router.use(restrictTo('teacher')); // Only teachers can manage students

router.get('/',        getStudents);
router.post('/',       createStudent);
router.put('/:id',     updateStudent);
router.delete('/:id',  deleteStudent);

module.exports = router;
