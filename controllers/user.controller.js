const {
    createProfileService,
    getMyProfileService,
  } = require('../services/user.service');
  
module.exports.createProfile = async (req, res) => {
try {
    const newUser = await createProfileService(req.user.userId, req.body);
    res.status(201).json(newUser);
    } catch (err) {
    res.status(400).json({ message: err.message });
    }
};
  
module.exports.getMyProfile = async (req, res) => {
    try {
      const user = await getMyProfileService(req.user.userId);
      res.status(200).json(user);
    } catch (err) {
      res.status(404).json({ message: err.message });
    }
};