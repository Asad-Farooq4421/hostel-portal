// Part 2: Login and roles
const User = require('../models/User');
const HttpError = require('../utils/HttpError');
const asyncHandler = require('../utils/asyncHandler');

// Sends the token together with the user's details (without the password).
function sendToken(res, statusCode, user) {
  res.status(statusCode).json({
    success: true,
    token: user.createToken(),
    user: publicUser(user)
  });
}

function publicUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    registrationNo: user.registrationNo,
    phone: user.phone
  };
}

// POST /api/auth/register
exports.register = asyncHandler(async (req, res) => {
  const { name, email, password, registrationNo, phone } = req.body;
  if (!String(registrationNo || '').trim()) throw new HttpError(400, 'Registration number is required.');

  // The role is fixed here. If we took it from req.body,
  // anyone could register themselves as a warden.
  const user = await User.create({
    name, email, password, registrationNo, phone, role: 'student'
  });

  sendToken(res, 201, user);
});

// POST /api/auth/login
exports.login = asyncHandler(async (req, res) => {
  // String() makes sure we search with plain text. Without it, someone could
  // send a MongoDB operator such as { "$gt": "" } instead of an email.
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  if (!email || !password) throw new HttpError(400, 'Enter your email and password.');

  const user = await User.findOne({ email }).select('+password');

  // Same message for both cases, so the reply does not show which emails exist.
  if (!user || !(await user.passwordMatches(password))) {
    throw new HttpError(401, 'Email or password is incorrect.');
  }

  sendToken(res, 200, user);
});

// GET /api/auth/me
exports.getMe = asyncHandler(async (req, res) => {
  res.json({ success: true, data: publicUser(req.user) });
});
