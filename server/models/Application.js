// Part 3: Applications and allotment
const mongoose = require('mongoose');

// The only moves allowed from each status.
const NEXT_STATUS = {
  'Pending': ['Approved', 'Rejected'],
  'Approved': ['Checked In'],
  'Checked In': ['Checked Out'],
  'Checked Out': [],
  'Rejected': []
};

// While an application is in one of these, the student cannot apply again.
const ACTIVE_STATUSES = ['Pending', 'Approved', 'Checked In'];

const applicationSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    room: { type: mongoose.Schema.Types.ObjectId, ref: 'Room', required: true },
    status: { type: String, enum: Object.keys(NEXT_STATUS), default: 'Pending' },
    isActive: { type: Boolean, default: true },
    note: { type: String, trim: true, maxlength: [300, 'Note is too long.'], default: '' },
    wardenRemark: { type: String, trim: true, maxlength: [300, 'Remark is too long.'], default: '' },
    // One entry per status change, so we can show when each step happened
    history: [{ _id: false, status: String, at: { type: Date, default: Date.now } }]
  },
  // optimisticConcurrency: if two wardens open the same application and both
  // click Approve, the second save fails instead of silently repeating it.
  { timestamps: true, optimisticConcurrency: true }
);

// Keeps isActive and history correct every time the status changes.
applicationSchema.pre('save', function () {
  if (this.isNew || this.isModified('status')) {
    this.isActive = ACTIVE_STATUSES.includes(this.status);
    this.history.push({ status: this.status });
  }
});

// One active application per student, enforced by the database itself.
applicationSchema.index(
  { student: 1 },
  { unique: true, partialFilterExpression: { isActive: true } }
);

module.exports = mongoose.model('Application', applicationSchema);
module.exports.NEXT_STATUS = NEXT_STATUS;
