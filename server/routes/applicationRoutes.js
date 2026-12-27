// Part 3: Applications and allotment
const express = require('express');
const applications = require('../controllers/applicationController');
const { protect, allowRoles } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.get('/', applications.getApplications);
router.post('/', allowRoles('student'), applications.apply);
router.delete('/:id', allowRoles('student'), applications.cancel);
router.put('/:id/status', allowRoles('warden'), applications.changeStatus);

module.exports = router;
