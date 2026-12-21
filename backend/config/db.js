const mongoose = require('mongoose');

/**
 * Maps Mongoose numeric readyState values to human-readable labels.
 */
const READY_STATE_LABELS = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

/**
 * Returns the current MongoDB connection state.
 */
function getDatabaseStatus() {
  return READY_STATE_LABELS[mongoose.connection.readyState] || 'unknown';
}

/**
 * Connects to MongoDB Atlas using MONGODB_URI from environment variables.
 * Never logs the URI itself so credentials cannot leak into logs.
 */
async function connectDB() {
  const uri = process.env.MONGODB_URI;

  if (!uri || !uri.trim()) {
    console.warn(
      '[DB] MONGODB_URI is not set. Server will start without a database connection.'
    );
    return { connected: false, reason: 'MONGODB_URI not configured' };
  }

  try {
    await mongoose.connect(uri.trim(), {
      serverSelectionTimeoutMS: 5000,
    });
    console.log(`[DB] MongoDB connected (${mongoose.connection.host}).`);
    return { connected: true };
  } catch (error) {
    console.error(`[DB] MongoDB connection failed: ${error.message}`);
    return { connected: false, reason: error.message };
  }
}

module.exports = {
  connectDB,
  getDatabaseStatus,
};
