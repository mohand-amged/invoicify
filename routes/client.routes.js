const express = require('express');
const router = express.Router();
const { addClient, getClients } = require('../controllers/client.controller');
const { protect } = require('../middlewares/authMiddleware');

router.get('/:userId', protect, getClients);
router.post('/:userId', protect, addClient);

module.exports = router;
