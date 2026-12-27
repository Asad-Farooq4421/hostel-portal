// An error that also carries an HTTP status code.
// Example: throw new HttpError(404, 'Room not found.');
// The error handler (middleware/errorHandler.js) turns it into a JSON reply.
class HttpError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}

module.exports = HttpError;
