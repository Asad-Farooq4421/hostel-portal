// Part 1: Rooms, fees and statistics
const mongoose = require('mongoose');

const feeSchema = new mongoose.Schema(
  {
    // A reference: we store only the student's id, and populate() fetches the rest.
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    room: { type: mongoose.Schema.Types.ObjectId, ref: 'Room', required: true },
    month: {
      type: String,
      required: [true, 'Month is required.'],
      match: [/^\d{4}-(0[1-9]|1[0-2])$/, 'Month must look like 2026-12.']
    },
    amount: {
      type: Number,
      required: [true, 'Amount is required.'],
      min: [1, 'Amount must be more than 0.']
    },
    status: { type: String, enum: ['Unpaid', 'Paid'], default: 'Unpaid' },
    paidAt: { type: Date, default: null }
  },
  { timestamps: true }
);

// One fee per student per month
feeSchema.index({ student: 1, month: 1 }, { unique: true });

module.exports = mongoose.model('Fee', feeSchema);
