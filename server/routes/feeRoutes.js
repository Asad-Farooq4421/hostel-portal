// Part 1: Rooms, fees and statistics
const express = require('express');
const fees = require('../controllers/feeController');
const { protect, allowRoles } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.get('/', fees.getFees);
router.post('/', allowRoles('warden'), fees.createFee);
router.put('/:id/pay', allowRoles('warden'), fees.markPaid);
router.delete('/:id', allowRoles('warden'), fees.deleteFee);

module.exports = router;
