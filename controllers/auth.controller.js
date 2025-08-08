const authService = require("../services/auth.service");
const User = require("../models/auth.model");
const crypto = require("crypto");
const sendEmail = require("../utils/sendEmail");
const bcrypt = require("bcryptjs");

const registerUser = async (req, res) => {
    try {
        const result = await authService.registerUser(req.body);
        res.status(201).json({ 
            success: true,
            message: "Registration successful. Please check your email to verify your account." 
        });
    } catch (error) {
        console.error('Registration Error:', error);
        const statusCode = error.message.includes('exists') ? 409 : 400;
        res.status(statusCode).json({ 
            success: false,
            message: error.message || 'Registration failed. Please try again.'
        });
    }
};

const loginUser = async (req, res) => {
    try {
        const result = await authService.loginUser(req.body);
        res.status(200).json({ 
            success: true,
            message: "Login successful",
            token: result.token,
            user: {
                id: result._id,
                name: result.name,
                email: result.email,
                isVerified: result.isVerified
            }
        });
    } catch (error) {
        console.error('Login Error:', error);
        const statusCode = error.message.includes('credentials') ? 401 : 400;
        res.status(statusCode).json({ 
            success: false,
            message: error.message || 'Login failed. Please check your credentials and try again.'
        });
    }
};

const verifyEmail = async (req, res) => {
    try {
        const result = await authService.verifyEmail(req.body);
        res.status(200).json({ 
            success: true,
            message: "Email verified successfully" 
        });
    } catch (error) {
        console.error('Email Verification Error:', error);
        res.status(500).json({ 
            success: false,
            message: 'An error occurred while verifying your email. Please try again.'
        });
    }
};

const requestPasswordReset = async (req, res) => {
    try {
        const result = await authService.requestPasswordReset(req.body);
        res.status(200).json({ 
            success: true,
            message: "Password reset request successful. Please check your email for a reset link." 
        });
    } catch (error) {
        console.error('Password Reset Request Error:', error);
        res.status(500).json({ 
            success: false,
            message: 'An error occurred while processing your request. Please try again.'
        });
    }
};

const resetPassword = async (req, res) => {
    try {
        const result = await authService.resetPassword(req.body);
        res.status(200).json({ 
            success: true,
            message: "Password reset successful. You can now log in with your new password." 
        });
    } catch (error) {
        console.error('Password Reset Error:', error);
        res.status(500).json({ 
            success: false,
            message: 'An error occurred while resetting your password. Please try again.'
        });
    }
};

module.exports = {
    registerUser,
    loginUser,
    verifyEmail,
    requestPasswordReset,
    resetPassword,
};