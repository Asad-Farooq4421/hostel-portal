// The entry point of the backend on Vercel.
// On your own computer, server/server.js starts and keeps running.
// On Vercel nothing keeps running: this function is called for each request.
const app = require('../server/server');
const connectDB = require('../server/config/db');

module.exports = async (req, res) => {
  try {
    await connectDB(); // does nothing if it is already connected
  } catch {
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json');
    return res.end(JSON.stringify({ success: false, error: 'The database is not available. Try again in a minute.' }));
  }
  return app(req, res);
};
