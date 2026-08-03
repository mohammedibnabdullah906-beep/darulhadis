const express  = require('express');
const router   = express.Router();
const { startSession, getExamSessions, getAllSessions, giveExtraTime, heartbeat, getMySubmitted } = require('../controllers/session.controller');
const { protect, restrictTo } = require('../middleware/auth.middleware');

router.use(protect);

router.post('/start',          restrictTo('student'), startSession);
router.post('/heartbeat',      restrictTo('student'), heartbeat);
router.get('/my-submitted',    restrictTo('student'), getMySubmitted);
router.get('/exam/:examId',    restrictTo('teacher'), getExamSessions);
router.get('/all',             restrictTo('teacher'), getAllSessions);
router.post('/extra-time',     restrictTo('teacher'), giveExtraTime);

module.exports = router;
