// Part 1: Rooms, fees and statistics
const Fee = require('../models/Fee');
const Application = require('../models/Application');
const HttpError = require('../utils/HttpError');
const asyncHandler = require('../utils/asyncHandler');

// GET /api/fees
// A student gets only their own fees. The warden gets everyone's.
exports.getFees = asyncHandler(async (req, res) => {
  const filter = req.user.role === 'student' ? { student: req.user._id } : {};

  const fees = await Fee.find(filter)
    .populate('student', 'name registrationNo')
    .populate('room', 'roomNumber')
    .sort({ month: -1, createdAt: -1 });

  res.json({ success: true, count: fees.length, data: fees });
});

// POST /api/fees   (warden only)
// Body: { studentId, month, amount }. If amount is left out, the room rent is used.
exports.createFee = asyncHandler(async (req, res) => {
  const { studentId, month, amount } = req.body;
  if (!studentId) throw new HttpError(400, 'Choose a student.');

  // Only a student who is living in the hostel can be charged.
  const stay = await Application.findOne({
    student: String(studentId),
    status: 'Checked In'
  }).populate('room');
  if (!stay) throw new HttpError(400, 'This student is not checked in to any room.');

  const fee = await Fee.create({
    student: stay.student,
    room: stay.room._id,
    month,
    amount: amount ?? stay.room.monthlyRent
  });

  res.status(201).json({ success: true, data: fee });
});

// PUT /api/fees/:id/pay   (warden only)
exports.markPaid = asyncHandler(async (req, res) => {
  // The filter includes status: 'Unpaid', so a paid fee cannot be paid twice.
  const fee = await Fee.findOneAndUpdate(
    { _id: req.params.id, status: 'Unpaid' },
    { status: 'Paid', paidAt: new Date() },
    { returnDocument: 'after' }
  );
  if (!fee) throw new HttpError(404, 'No unpaid fee found with this id.');

  res.json({ success: true, data: fee });
});

// DELETE /api/fees/:id   (warden only, for a fee added by mistake)
exports.deleteFee = asyncHandler(async (req, res) => {
  const fee = await Fee.findOneAndDelete({ _id: req.params.id, status: 'Unpaid' });
  if (!fee) throw new HttpError(404, 'Only an unpaid fee can be deleted.');

  res.json({ success: true, message: 'Fee deleted.' });
});
