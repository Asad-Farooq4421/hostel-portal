// Every controller talks to the database, so every controller is async.
// Express 4 does not catch errors from async functions on its own.
// This wrapper catches them and passes them to the error handler,
// so we do not have to repeat try/catch in every controller.
function asyncHandler(controller) {
  return (req, res, next) => controller(req, res, next).catch(next);
}

module.exports = asyncHandler;
