// Every error in the app ends up here and leaves as a clean JSON reply.
function errorHandler(err, req, res, next) {
  // An id that is not a valid MongoDB id, e.g. /api/rooms/abc
  if (err.name === 'CastError') {
    return res.status(400).json({ success: false, error: `'${err.value}' is not a valid ${err.path}.` });
  }

  // A schema rule was broken, e.g. a required field is missing
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((item) => item.message);
    return res.status(400).json({ success: false, error: messages.join(' ') });
  }

  // A value that must be unique already exists (MongoDB error code 11000)
  if (err.code === 11000) {
    return res.status(409).json({ success: false, error: duplicateMessage(err) });
  }

  // Two people changed the same record at the same moment
  if (err.name === 'VersionError') {
    return res.status(409).json({
      success: false,
      error: 'Someone else just updated this record. Refresh and try again.'
    });
  }

  const statusCode = err.statusCode || 500;
  if (statusCode === 500) console.error(err);

  res.status(statusCode).json({
    success: false,
    error: statusCode === 500 ? 'Something went wrong on the server.' : err.message
  });
}

function duplicateMessage(err) {
  const fields = Object.keys(err.keyPattern || {});
  if (fields.includes('email')) return 'An account with this email already exists.';
  if (fields.includes('registrationNo')) return 'An account with this registration number already exists.';
  if (fields.includes('roomNumber')) return 'A room with this number already exists.';
  if (fields.includes('month')) return 'This student already has a fee for that month.';
  if (fields.includes('student')) return 'You already have an active application.';
  return 'This record already exists.';
}

module.exports = errorHandler;
