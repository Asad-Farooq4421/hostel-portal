// Part 1: Rooms, fees and statistics
const express = require('express');
const rooms = require('../controllers/roomController');
const { protect, allowRoles } = require('../middleware/auth');

const router = express.Router();

router.use(protect); // everything below needs a login

router.get('/', rooms.getRooms);
router.get('/:id/residents', allowRoles('warden'), rooms.getResidents);
router.post('/', allowRoles('warden'), rooms.createRoom);
router.put('/:id', allowRoles('warden'), rooms.updateRoom);
router.delete('/:id', allowRoles('warden'), rooms.deleteRoom);

module.exports = router;
