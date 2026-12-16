import mongoose from "mongoose";

let dbConnected = false;
let lastDbError = null;

/**
 * Connects to MongoDB if MONGODB_URI is provided.
 * Automatically falls back to the in-memory Map store when blank or unreachable.
 */
export async function connectDB() {
  const uri = process.env.MONGODB_URI?.trim();

  if (!uri) {
    lastDbError = "MONGODB_URI is not configured";
    console.log("[DB] MONGODB_URI not set. Using in-memory Map store.");
    dbConnected = false;
    return false;
  }

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
    });
    dbConnected = true;
    lastDbError = null;
    console.log("[DB] Connected to MongoDB.");
    return true;
  } catch (err) {
    dbConnected = false;
    lastDbError = err.message;
    console.warn(
      `[DB] Failed to connect to MongoDB (${err.message}). Falling back to in-memory Map store.`
    );
    return false;
  }
}

export function isDbConnected() {
  return dbConnected && mongoose.connection.readyState === 1;
}

export function getDbError() {
  return lastDbError;
}
