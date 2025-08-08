// services/authService.js
const bcrypt = require('bcryptjs');
const User = require('../models/auth.model');
const generateToken = require('../utils/generateToken');
const crypto = require('crypto');
const sendEmail = require('../utils/sendEmail');

const registerUser = async ({ name, email, password }) => {
  const existingUser = await User.findOne({ email });
  if (existingUser) throw new Error("User already exists");

  const hashedPassword = await bcrypt.hash(password, 10);
  const emailToken = crypto.randomBytes(32).toString('hex');
  const emailTokenExpire = Date.now() + 1000 * 60 * 60 * 24; // 24 hours

  const user = await User.create({
      name,
      email,
      password: hashedPassword,
      emailToken,
      emailTokenExpire,
      isVerified: false
    });

    // ⬇️ Send verification email
    const verifyURL = `${process.env.BASE_URL}/api/auth/verify/${emailToken}`;

    await sendEmail(
        user.email,
        "Verify Your Email",
        `<h2>Welcome, ${user.name}</h2><p>Click to verify:</p><a href="${verifyURL}">${verifyURL}</a>`
    );
    
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    token: generateToken(user._id),
  };
};

const loginUser = async ({ email, password }) => {
  const user = await User.findOne({ email });
  if (!user) throw new Error("Invalid credentials");

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) throw new Error("Invalid credentials");

  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    token: generateToken(user._id),
  };
};


const verifyEmail = async ({ token }) => {
    const user = await User.findOne({ 
      emailToken: token,
      emailTokenExpire: { $gt: Date.now() }
    });
    
    if (!user) {
      throw new Error("Invalid or expired token. Please request a new verification email.");
    }
  
    user.isVerified = true;
    user.emailToken = undefined;
    user.emailTokenExpire = undefined;
    await user.save();
  
    return { 
      success: true,
      message: "Email verified successfully" 
    };
};

const requestPasswordReset = async (req, res) => {
    try {
        const { email } = req.body;
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(404).json({ 
                success: false,
                message: "If an account with this email exists, a password reset link has been sent." 
            });
        }
  
        const resetToken = crypto.randomBytes(32).toString('hex');
        user.resetToken = resetToken;
        user.resetTokenExpire = Date.now() + 1000 * 60 * 60; // 1 ساعة
        await user.save();

        const resetURL = `${process.env.BASE_URL}/reset-password?token=${resetToken}`;

        await sendEmail(
            user.email,
            "Reset Your Password",
            `<p>Click the link below to reset your password:</p><a href="${resetURL}">${resetURL}</a>`
        );
        
        res.json({ 
            success: true,
            message: "If an account with this email exists, a password reset link has been sent." 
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
      const { token, newPassword } = req.body;
    
      const user = await User.findOne({
          resetToken: token,
          resetTokenExpire: { $gt: Date.now() },
      });
    
      if (!user) {
          return res.status(400).json({ 
              success: false,
              message: "Invalid or expired token. Please request a new password reset." 
          });
      }
    
      const hashedPassword = await bcrypt.hash(newPassword, 10);
      user.password = hashedPassword;
      user.resetToken = undefined;
      user.resetTokenExpire = undefined;
      await user.save();
    
      // Send confirmation email
      await sendEmail(
          user.email,
          "Password Reset Successful",
          `<p>Your password has been successfully reset. If you did not make this change, please contact support immediately.</p>`
      );
    
      res.json({ 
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

module.exports = { registerUser, loginUser, requestPasswordReset, resetPassword, verifyEmail };
