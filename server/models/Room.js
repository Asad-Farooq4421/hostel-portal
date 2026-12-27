// Part 1: Rooms, fees and statistics
const mongoose = require('mongoose');

const roomSchema = new mongoose.Schema(
  {
    roomNumber: {
      type: String,
      required: [true, 'Room number is required.'],
      unique: true,
      trim: true,
      uppercase: true
    },
    block: {
      type: String,
      required: [true, 'Block is required.'],
      enum: { values: ['A', 'B'], message: 'Block must be A or B.' }
    },
    floor: {
      type: Number,
      required: [true, 'Floor is required.'],
      min: [0, 'Floor cannot be below 0.'],
      max: [5, 'Floor cannot be above 5.'],
      validate: { validator: Number.isInteger, message: 'Floor must be a whole number.' }
    },
    // How many beds the room has
    capacity: {
      type: Number,
      required: [true, 'Number of beds is required.'],
      min: [1, 'A room needs at least 1 bed.'],
      max: [4, 'A room can have at most 4 beds.'],
      validate: { validator: Number.isInteger, message: 'Beds must be a whole number.' }
    },
    // How many of those beds are taken. Only the allotment code changes this.
    occupied: { type: Number, default: 0, min: 0 },
    monthlyRent: {
      type: Number,
      required: [true, 'Monthly rent is required.'],
      min: [0, 'Rent cannot be negative.']
    },
    hasAC: { type: Boolean, default: false }
  },
  { timestamps: true, toJSON: { virtuals: true } }
);

// A virtual is calculated when it is read. It is not stored in MongoDB.
roomSchema.virtual('freeBeds').get(function () {
  return this.capacity - this.occupied;
});

module.exports = mongoose.model('Room', roomSchema);
