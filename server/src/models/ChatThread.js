import crypto from "node:crypto";
import mongoose from "mongoose";
import { isDbConnected } from "../config/db.js";

const chatThreadSchema = new mongoose.Schema(
  {
    threadId: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    title: { type: String, required: true, trim: true },
    messages: { type: [mongoose.Schema.Types.Mixed], default: [] },
  },
  { timestamps: true }
);

const ChatThreadModel =
  mongoose.models.ChatThread || mongoose.model("ChatThread", chatThreadSchema);

// In-memory fallback store keyed by threadId
const memoryThreads = new Map();

function clone(obj) {
  return structuredClone(obj);
}

export async function listChatThreads(userId) {
  if (isDbConnected()) {
    return ChatThreadModel.find({ userId }).sort({ updatedAt: -1 }).lean();
  }

  return Array.from(memoryThreads.values())
    .filter((t) => t.userId === userId)
    .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
    .map(clone);
}

export async function getChatThreadById(threadId) {
  if (isDbConnected()) {
    const doc = await ChatThreadModel.findOne({ threadId }).lean();
    return doc || null;
  }

  const found = memoryThreads.get(threadId);
  return found ? clone(found) : null;
}

export async function upsertChatThread({ threadId, userId, title, messages }) {
  const id = threadId || crypto.randomUUID();
  const now = new Date().toISOString();
  const safeTitle = String(title || "New conversation").trim().slice(0, 120) || "New conversation";
  const safeMessages = Array.isArray(messages) ? messages : [];

  if (isDbConnected()) {
    const doc = await ChatThreadModel.findOneAndUpdate(
      { threadId: id, userId },
      {
        $set: {
          title: safeTitle,
          messages: safeMessages,
          updatedAt: now,
        },
        $setOnInsert: {
          threadId: id,
          userId,
          createdAt: now,
        },
      },
      { new: true, upsert: true }
    ).lean();
    return doc;
  }

  const existing = memoryThreads.get(id);
  const record = {
    threadId: id,
    userId,
    title: safeTitle,
    messages: clone(safeMessages),
    createdAt: existing?.createdAt || now,
    updatedAt: now,
  };
  memoryThreads.set(id, clone(record));
  return clone(record);
}

export async function deleteChatThread(threadId, userId) {
  if (isDbConnected()) {
    const res = await ChatThreadModel.deleteOne({ threadId, userId });
    return res.deletedCount > 0;
  }

  const existing = memoryThreads.get(threadId);
  if (!existing || existing.userId !== userId) return false;
  return memoryThreads.delete(threadId);
}
