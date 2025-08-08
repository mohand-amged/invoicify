const User = require('../models/User.model');

exports.createProfileService = async (userId, body) => {
  const { fullName, phoneNumber, businessName, address } = body;

  const userExists = await User.findOne({ authId: userId });
  if (userExists) throw new Error('Profile already exists');

  const newUser = await User.create({
    authId: userId,
    fullName,
    phoneNumber,
    businessName,
    address
  });

  return newUser;
};

exports.getMyProfileService = async (userId) => {
  const user = await User.findOne({ authId: userId }).populate('authId', 'email');
  if (!user) throw new Error('User not found');

  return user;
};