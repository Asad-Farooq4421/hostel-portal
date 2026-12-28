// The starting point of the backend.
// A request passes through this file from top to bottom.
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const errorHandler = require('./middleware/errorHandler');

const app = express();
const PORT = process.env.PORT || 5000;

// 1. Middleware that runs on every request
app.use(cors({ origin: process.env.CLIENT_URL || false })); // lets our Angular app read replies in the browser
app.use(express.json()); // turns the JSON body into req.body

// 2. Routes
app.get('/', (req, res) => res.json({ success: true, message: 'Hostel Portal API is running.' }));
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/rooms', require('./routes/roomRoutes'));
app.use('/api/applications', require('./routes/applicationRoutes'));
app.use('/api/fees', require('./routes/feeRoutes'));
app.use('/api/stats', require('./routes/statsRoutes'));

// 3. No route matched
app.use((req, res) => {
  res.status(404).json({ success: false, error: `${req.method} ${req.originalUrl} does not exist.` });
});

// 4. Any error thrown above lands here
app.use(errorHandler);

// This part runs only on your own computer (node server.js).
// Connect to the database first, then start listening.
if (require.main === module) {
  connectDB()
    .then(() => app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`)))
    .catch((error) => {
      console.error(`Could not connect to MongoDB: ${error.message}`);
      console.error('Is the MongoDB service running on this computer?');
      process.exit(1);
    });
}

module.exports = app; // Vercel uses the app from api/index.js
