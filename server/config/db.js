// Opens the connection between Node.js and MongoDB.
const mongoose = require('mongoose');

async function connectDB() {
  if (mongoose.connection.readyState === 1) return; // already connected

  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 8000 });
  console.log(`MongoDB connected: ${mongoose.connection.name}`);
}

module.exports = connectDB;
