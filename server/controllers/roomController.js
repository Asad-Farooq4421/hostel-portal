// Part 1: Rooms, fees and statistics
const Room = require('../models/Room');
const Application = require('../models/Application');
const HttpError = require('../utils/HttpError');
const asyncHandler = require('../utils/asyncHandler');

// Take only the fields a warden may set. "occupied" is left out on purpose:
// beds are filled by approving applications, never typed in by hand.
function pickRoomFields(body) {
  const allowed = ['roomNumber', 'block', 'floor', 'capacity', 'monthlyRent', 'hasAC'];
  const fields = {};
  for (const name of allowed) {
    if (body[name] !== undefined) fields[name] = body[name];
  }
  return fields;
}

// GET /api/rooms
exports.getRooms = asyncHandler(async (req, res) => {
  const rooms = await Room.find().sort({ block: 1, floor: 1, roomNumber: 1 });
  res.json({ success: true, count: rooms.length, data: rooms });
});

// GET /api/rooms/:id/residents   (warden only)
exports.getResidents = asyncHandler(async (req, res) => {
  const residents = await Application.find({
    room: req.params.id,
    status: { $in: ['Approved', 'Checked In'] }
  }).populate('student', 'name registrationNo phone');

  res.json({ success: true, count: residents.length, data: residents });
});

// POST /api/rooms   (warden only)
exports.createRoom = asyncHandler(async (req, res) => {
  const room = await Room.create(pickRoomFields(req.body));
  res.status(201).json({ success: true, data: room });
});

// PUT /api/rooms/:id   (warden only)
exports.updateRoom = asyncHandler(async (req, res) => {
  const fields = pickRoomFields(req.body);
  const filter = { _id: req.params.id };

  // A room cannot have fewer beds than the students already living in it.
  if (fields.capacity !== undefined) filter.occupied = { $lte: Number(fields.capacity) };

  const room = await Room.findOneAndUpdate(filter, fields, { returnDocument: 'after', runValidators: true });

  if (!room) {
    const exists = await Room.exists({ _id: req.params.id });
    if (!exists) throw new HttpError(404, 'Room not found.');
    throw new HttpError(400, 'Beds cannot be fewer than the students already in this room.');
  }

  res.json({ success: true, data: room });
});

// DELETE /api/rooms/:id   (warden only)
exports.deleteRoom = asyncHandler(async (req, res) => {
  // Old applications and fees still point to their room, so a room that was
  // ever used is kept. Otherwise those records would point to nothing.
  const inUse = await Application.exists({ room: req.params.id });
  if (inUse) throw new HttpError(400, 'This room has application records, so it cannot be deleted.');

  const room = await Room.findOneAndDelete({ _id: req.params.id, occupied: 0 });
  if (!room) throw new HttpError(404, 'Room not found.');

  res.json({ success: true, message: `Room ${room.roomNumber} deleted.` });
});
