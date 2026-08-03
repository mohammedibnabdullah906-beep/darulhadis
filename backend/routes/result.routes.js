const express  = require('express');
const router   = express.Router();
const { submitExam, getAllResults, getMyResult } = require('../controllers/result.controller');
const { protect, restrictTo } = require('../middleware/auth.middleware');

router.use(protect);

router.post('/submit',       restrictTo('student'), submitExam);
router.get('/',              restrictTo('teacher'), getAllResults);
router.get('/my/:examId',    restrictTo('student'), getMyResult);

module.exports = router;
