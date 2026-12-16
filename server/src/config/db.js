import mongoose from "mongoose";

let dbConnected = false;
let lastDbError = null;
let reconnectTimer = null;

/**
 * Connects to MongoDB if MONGODB_URI is provided.
 * Automatically falls back to the in-memory Map store when blank or unreachable,
 * and retries in the background every 30s if initial boot occurred before Atlas IP propagation.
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
      dbName: process.env.MONGODB_DB_NAME?.trim() || "thryvora",
    });
    dbConnected = true;
    lastDbError = null;
    if (reconnectTimer) {
      clearInterval(reconnectTimer);
      reconnectTimer = null;
    }
    console.log(`[DB] Connected to MongoDB (db: ${mongoose.connection.name}).`);
    return true;
  } catch (err) {
    dbConnected = false;
    lastDbError = err.message;
    console.warn(
      `[DB] Failed to connect to MongoDB (${err.message}). Falling back to in-memory Map store.`
    );
    if (!reconnectTimer) {
      reconnectTimer = setInterval(async () => {
        if (isDbConnected()) return;
        try {
          await mongoose.connect(uri, {
            serverSelectionTimeoutMS: 5000,
            dbName: process.env.MONGODB_DB_NAME?.trim() || "thryvora",
          });
          dbConnected = true;
          lastDbError = null;
          clearInterval(reconnectTimer);
          reconnectTimer = null;
          console.log(`[DB] Reconnected to MongoDB (db: ${mongoose.connection.name}).`);
        } catch (retryErr) {
          lastDbError = retryErr.message;
        }
      }, 30_000);
      reconnectTimer.unref?.();
    }
    return false;
  }
}

export function isDbConnected() {
  return dbConnected && mongoose.connection.readyState === 1;
}

export function getDbError() {
  return lastDbError;
}
