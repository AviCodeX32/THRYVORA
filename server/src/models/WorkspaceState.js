import mongoose from "mongoose";
import { isDbConnected } from "../config/db.js";

const workspaceStateSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, unique: true, index: true },
    proposals: { type: [mongoose.Schema.Types.Mixed], default: [] },
    transactions: { type: [mongoose.Schema.Types.Mixed], default: [] },
    limits: { type: mongoose.Schema.Types.Mixed, default: {} },
    autoRules: { type: mongoose.Schema.Types.Mixed, default: {} },
    approvedMerchants: { type: [String], default: [] },
    restricted: { type: [String], default: [] },
    enabled: { type: [String], default: [] },
    audit: { type: [mongoose.Schema.Types.Mixed], default: [] },
    preferences: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

const WorkspaceStateModel =
  mongoose.models.WorkspaceState ||
  mongoose.model("WorkspaceState", workspaceStateSchema);

// In-memory fallback store keyed by userId
const memoryWorkspaces = new Map();

function clone(obj) {
  return structuredClone(obj);
}

export async function getWorkspaceState(userId) {
  if (!userId) return null;

  if (isDbConnected()) {
    const doc = await WorkspaceStateModel.findOne({ userId }).lean();
    return doc || null;
  }

  const found = memoryWorkspaces.get(userId);
  return found ? clone(found) : null;
}

export async function upsertWorkspaceState(userId, patch) {
  const now = new Date().toISOString();
  const allowedFields = [
    "proposals",
    "transactions",
    "limits",
    "autoRules",
    "approvedMerchants",
    "restricted",
    "enabled",
    "audit",
    "preferences",
  ];

  const sanitizedPatch = {};
  for (const key of allowedFields) {
    if (patch[key] !== undefined) {
      sanitizedPatch[key] = patch[key];
    }
  }

  if (isDbConnected()) {
    const doc = await WorkspaceStateModel.findOneAndUpdate(
      { userId },
      {
        $set: { ...sanitizedPatch, updatedAt: now },
        $setOnInsert: { userId, createdAt: now },
      },
      { new: true, upsert: true }
    ).lean();
    return doc;
  }

  const existing = memoryWorkspaces.get(userId) || {
    userId,
    proposals: [],
    transactions: [],
    limits: {},
    autoRules: {},
    approvedMerchants: [],
    restricted: [],
    enabled: [],
    audit: [],
    preferences: {},
    createdAt: now,
  };
  const next = {
    ...existing,
    ...clone(sanitizedPatch),
    updatedAt: now,
  };
  memoryWorkspaces.set(userId, clone(next));
  return clone(next);
}
