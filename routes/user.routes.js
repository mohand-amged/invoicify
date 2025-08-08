const express = require('express');
const { createProfile, getMyProfile } = require('../controllers/user.controller');
const { protect } = require('../middlewares/authMiddleware');

const router = express.Router();

// Define routes
router.post('/create', protect, createProfile);
router.get('/me', protect, getMyProfile);

module.exports = router;