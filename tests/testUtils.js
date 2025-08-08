const jwt = require('jsonwebtoken');
const Auth = require('../models/auth.model');

// Generate JWT token for testing
const generateAuthToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '90d',
  });
};

// Create a test user and get auth token
const createTestUser = async (userData = {}) => {
  const defaultUser = {
    name: 'Test User',
    email: 'test@example.com',
    password: 'test1234',
    role: 'user',
    ...userData,
  };

  const user = await Auth.create(defaultUser);
  const token = generateAuthToken(user._id);
  
  return { user, token };
};

module.exports = {
  generateAuthToken,
  createTestUser,
};
