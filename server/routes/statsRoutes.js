// Part 1: Rooms, fees and statistics
const express = require('express');
const { getStats } = require('../controllers/statsController');
const { protect, allowRoles } = require('../middleware/auth');

const router = express.Router();

router.get('/', protect, allowRoles('warden'), getStats);

module.exports = router;
