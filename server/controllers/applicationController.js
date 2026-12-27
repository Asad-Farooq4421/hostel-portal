// Part 3: Applications and allotment
const Application = require('../models/Application');
const Room = require('../models/Room');
const HttpError = require('../utils/HttpError');
const asyncHandler = require('../utils/asyncHandler');

const { NEXT_STATUS } = Application;

// GET /api/applications
// A student gets only their own applications. The warden gets everyone's.
exports.getApplications = asyncHandler(async (req, res) => {
  const filter = req.user.role === 'student' ? { student: req.user._id } : {};

  const applications = await Application.find(filter)
    .populate('student', 'name registrationNo phone')
    .populate('room')
    .sort({ createdAt: -1 });

  res.json({ success: true, count: applications.length, data: applications });
});

// POST /api/applications   (student only)
// Body: { roomId, note }
exports.apply = asyncHandler(async (req, res) => {
  const { roomId, note } = req.body;
  if (!roomId) throw new HttpError(400, 'Choose a room.');

  const room = await Room.findById(String(roomId));
  if (!room) throw new HttpError(404, 'Room not found.');
  if (room.occupied >= room.capacity) throw new HttpError(400, 'This room is already full.');

  // If the student already has an active application, the unique index in
  // models/Application.js rejects this and the error handler replies 409.
  const application = await Application.create({ student: req.user._id, room: room._id, note });

  // The warden may have deleted the room while we were saving.
  if (!(await Room.exists({ _id: room._id }))) {
    await application.deleteOne();
    throw new HttpError(404, 'This room was just removed. Choose another room.');
  }

  res.status(201).json({ success: true, data: application });
});

// DELETE /api/applications/:id   (student only, while still Pending)
exports.cancel = asyncHandler(async (req, res) => {
  const application = await Application.findOneAndDelete({
    _id: req.params.id,
    student: req.user._id, // only their own
    status: 'Pending'
  });
  if (!application) throw new HttpError(404, 'You have no pending application to cancel.');

  res.json({ success: true, message: 'Application cancelled.' });
});

// PUT /api/applications/:id/status   (warden only)
// Body: { status, roomId, remark }. roomId is optional and only used on approval,
// when the warden wants to allot a different room than the one requested.
exports.changeStatus = asyncHandler(async (req, res) => {
  const { status, roomId, remark } = req.body;

  const application = await Application.findById(req.params.id);
  if (!application) throw new HttpError(404, 'Application not found.');

  // Step 1: is this move allowed?
  const allowed = NEXT_STATUS[application.status];
  if (!allowed.includes(status)) {
    throw new HttpError(
      400,
      `Cannot move from ${application.status} to ${status}. Allowed: ${allowed.join(', ') || 'none'}.`
    );
  }

  // Step 2: approving takes a bed. If no bed is free, this throws and we stop here.
  if (status === 'Approved') {
    if (roomId) application.room = roomId;
    await takeBed(application.room);
  }

  // Step 3: save the new status.
  application.status = status;
  if (remark !== undefined) application.wardenRemark = remark;
  try {
    await application.save();
  } catch (error) {
    // The save failed, so give back the bed we took in step 2.
    if (status === 'Approved') await releaseBed(application.room);
    throw error;
  }

  // Step 4: checking out frees the bed for the next student.
  if (status === 'Checked Out') await releaseBed(application.room);

  await application.populate([
    { path: 'student', select: 'name registrationNo phone' },
    { path: 'room' }
  ]);
  res.json({ success: true, data: application });
});

// Checks for a free bed and takes it in ONE database step.
// If we first read the room and then updated it, two wardens could both see
// "1 bed free" and both take it. MongoDB runs this as a single action, so
// only one of them can win.
async function takeBed(roomId) {
  const room = await Room.findOneAndUpdate(
    { _id: roomId, $expr: { $lt: ['$occupied', '$capacity'] } },
    { $inc: { occupied: 1 } }
  );
  if (!room) throw new HttpError(400, 'This room is full. Choose another room.');
}

async function releaseBed(roomId) {
  await Room.updateOne({ _id: roomId, occupied: { $gt: 0 } }, { $inc: { occupied: -1 } });
}
