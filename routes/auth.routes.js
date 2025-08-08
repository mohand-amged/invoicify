const express = require("express");
const router = express.Router();
const { registerUser, loginUser, requestPasswordReset, resetPassword, verifyEmail } = require("../controllers/auth.controller");
const { 
    registerValidation, 
    loginValidation, 
    requestResetValidation, 
    resetPasswordValidation, 
    validate 
} = require("../middlewares/validation");
const { authLimiter, sensitiveLimiter } = require("../middlewares/rateLimiter");

// Public routes with rate limiting
router.post("/register", authLimiter, registerValidation, validate, registerUser);
router.post("/login", authLimiter, loginValidation, validate, loginUser);
router.post('/request-reset', sensitiveLimiter, requestResetValidation, validate, requestPasswordReset);
router.post('/reset-password', sensitiveLimiter, resetPasswordValidation, validate, resetPassword);

// Email verification
router.get('/verify/:token', verifyEmail);

module.exports = router;