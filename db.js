const mongoose = require('mongoose');

let mongodInstance = null;

const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/mediqueue';

  try {
    // Attempt connecting to configured or local MongoDB with a short timeout
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 2000
    });
    console.log(`[MediQueue DB] Connected to MongoDB at: ${mongoUri}`);
  } catch (err) {
    console.warn(`[MediQueue DB] Direct connection to ${mongoUri} failed (${err.message}). Starting in-memory MongoDB fallback...`);
    try {
      const { MongoMemoryServer } = require('mongodb-memory-server');
      mongodInstance = await MongoMemoryServer.create();
      const inMemoryUri = mongodInstance.getUri();
      await mongoose.connect(inMemoryUri);
      console.log(`[MediQueue DB] Successfully connected to in-memory MongoDB: ${inMemoryUri}`);
    } catch (memErr) {
      console.error('[MediQueue DB] In-memory MongoDB failed to start:', memErr.message);
      throw memErr;
    }
  }
};

const disconnectDB = async () => {
  await mongoose.disconnect();
  if (mongodInstance) {
    await mongodInstance.stop();
  }
};

module.exports = { connectDB, disconnectDB };
