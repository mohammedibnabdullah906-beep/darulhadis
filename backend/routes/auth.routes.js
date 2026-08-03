/**
 * auth.routes.js - Authentication endpoints
 */

const express = require('express');
const router  = express.Router();
const { login, getMe, seedTeacher } = require('../controllers/auth.controller');
const { protect } = require('../middleware/auth.middleware');

router.post('/login',        login);
router.get('/me',            protect, getMe);
router.post('/seed-teacher', seedTeacher); // Run once for initial setup

module.exports = router;
