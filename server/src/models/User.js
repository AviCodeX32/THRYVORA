import crypto from "node:crypto";
import mongoose from "mongoose";
import { isDbConnected } from "../config/db.js";

const userSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    passwordHash: { type: String, required: true },
    isDemo: { type: Boolean, default: false },
    limits: {
      type: mongoose.Schema.Types.Mixed,
      default: () => ({
        maxBudgetUsdc: 0.5,
        autoApproveLimitUsdc: 0.2,
        transaction: 5000,
        daily: 10000,
        monthly: 50000,
      }),
    },
  },
  { timestamps: true }
);

const UserModel = mongoose.models.User || mongoose.model("User", userSchema);

// In-memory fallback store keyed by userId
const memoryUsers = new Map();

function clone(obj) {
  return structuredClone(obj);
}

export function sanitizeUser(user) {
  if (!user) return null;
  return {
    userId: user.userId,
    name: user.name,
    email: user.email,
    isDemo: Boolean(user.isDemo),
    limits: user.limits || {
      maxBudgetUsdc: 0.5,
      autoApproveLimitUsdc: 0.2,
      transaction: 5000,
      daily: 10000,
      monthly: 50000,
    },
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export async function findUserByEmail(email) {
  const normalized = String(email || "").trim().toLowerCase();
  if (!normalized) return null;

  if (isDbConnected()) {
    const doc = await UserModel.findOne({ email: normalized }).lean();
    return doc || null;
  }

  for (const user of memoryUsers.values()) {
    if (user.email === normalized) return clone(user);
  }
  return null;
}

export async function findUserById(userId) {
  if (!userId) return null;

  if (isDbConnected()) {
    const doc = await UserModel.findOne({ userId }).lean();
    return doc || null;
  }

  const found = memoryUsers.get(userId);
  return found ? clone(found) : null;
}

export async function createUser({ name, email, passwordHash, isDemo = false, limits }) {
  const now = new Date().toISOString();
  const normalizedEmail = String(email).trim().toLowerCase();
  const user = {
    userId: crypto.randomUUID(),
    name: String(name).trim(),
    email: normalizedEmail,
    passwordHash,
    isDemo: Boolean(isDemo),
    limits: limits || {
      maxBudgetUsdc: 0.5,
      autoApproveLimitUsdc: 0.2,
      transaction: 5000,
      daily: 10000,
      monthly: 50000,
    },
    createdAt: now,
    updatedAt: now,
  };

  if (isDbConnected()) {
    const doc = await UserModel.create(user);
    return doc.toObject();
  }

  memoryUsers.set(user.userId, clone(user));
  return clone(user);
}

export async function updateUserById(userId, updates) {
  const existing = await findUserById(userId);
  if (!existing) return null;

  const next = {
    ...existing,
    ...updates,
    updatedAt: new Date().toISOString(),
  };

  if (isDbConnected()) {
    const doc = await UserModel.findOneAndUpdate(
      { userId },
      { $set: { ...updates, updatedAt: next.updatedAt } },
      { new: true }
    ).lean();
    return doc || null;
  }

  memoryUsers.set(userId, clone(next));
  return clone(next);
}
