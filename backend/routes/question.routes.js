const express  = require('express');
const router   = express.Router();
const { getQuestionsByExam, createQuestion, updateQuestion, deleteQuestion } = require('../controllers/question.controller');
const { protect, restrictTo } = require('../middleware/auth.middleware');

router.use(protect);

router.get('/exam/:examId',  getQuestionsByExam);
router.post('/',             restrictTo('teacher'), createQuestion);
router.put('/:id',           restrictTo('teacher'), updateQuestion);
router.delete('/:id',        restrictTo('teacher'), deleteQuestion);

module.exports = router;
