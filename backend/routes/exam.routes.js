const express  = require('express');
const router   = express.Router();
const { getExams, getExamById, createExam, updateExam, deleteExam } = require('../controllers/exam.controller');
const { protect, restrictTo } = require('../middleware/auth.middleware');

router.use(protect); // All exam routes require authentication

router.get('/',     getExams);
router.get('/:id',  getExamById);
router.post('/',    restrictTo('teacher'), createExam);
router.put('/:id',  restrictTo('teacher'), updateExam);
router.delete('/:id', restrictTo('teacher'), deleteExam);

module.exports = router;
