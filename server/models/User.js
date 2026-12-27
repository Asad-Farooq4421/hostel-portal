// Part 2: Login and roles
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Name is required.'], trim: true, maxlength: 80 },
    email: {
      type: String,
      required: [true, 'Email is required.'],
      unique: true,
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email address.']
    },
    password: {
      type: String,
      required: [true, 'Password is required.'],
      minlength: [8, 'Password must be at least 8 characters.'],
      select: false // never sent back by normal queries
    },
    role: { type: String, enum: ['student', 'warden'], default: 'student' },
    // Only students have a registration number, so the warden may leave it empty.
    // "sparse" means the unique rule ignores records where the field is missing.
    registrationNo: { type: String, trim: true, uppercase: true, unique: true, sparse: true },
    phone: { type: String, trim: true }
  },
  { timestamps: true }
);

// Runs just before a user is saved. The real password is never stored,
// only a one-way hash of it.
userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.passwordMatches = function (typedPassword) {
  return bcrypt.compare(typedPassword, this.password);
};

userSchema.methods.createToken = function () {
  return jwt.sign({ id: this._id, role: this.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '1d'
  });
};

module.exports = mongoose.model('User', userSchema);
