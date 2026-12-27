// Opens the connection between Node.js and MongoDB.
const mongoose = require('mongoose');

async function connectDB() {
  try {
    const connection = await mongoose.connect(process.env.MONGO_URI);
    console.log(`MongoDB connected: ${connection.connection.name}`);
  } catch (error) {
    console.error(`Could not connect to MongoDB: ${error.message}`);
    console.error('Is the MongoDB service running on this computer?');
    process.exit(1);
  }
}

module.exports = connectDB;
