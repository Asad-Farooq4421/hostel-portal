// Part 2: Login and roles
// Two checks that run before a controller.
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const HttpError = require('../utils/HttpError');
const asyncHandler = require('../utils/asyncHandler');

// Check 1: is this person logged in?
// The browser sends the token in a header like this:
//   Authorization: Bearer eyJhbGciOi...
exports.protect = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    throw new HttpError(401, 'Please log in first.');
  }

  const token = header.split(' ')[1];
  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    throw new HttpError(401, 'Your session has expired. Please log in again.');
  }

  const user = await User.findById(payload.id);
  if (!user) throw new HttpError(401, 'This account no longer exists.');

  req.user = user; // controllers can now use req.user
  next();
});

// Check 2: does this person have the right role?
// Used like this: allowRoles('warden')
exports.allowRoles = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return next(new HttpError(403, `Only a ${roles.join(' or ')} can do this.`));
  }
  next();
};
