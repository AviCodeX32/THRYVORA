import mongoose from "mongoose";
import { isDbConnected } from "../config/db.js";

const stepSchema = new mongoose.Schema(
  {
    stepNumber: { type: Number, required: true },
    type: {
      type: String,
      enum: [
        "PLANNING",
        "RAG_RETRIEVAL",
        "FREE_TOOL",
        "HTTP_402_QUOTE",
        "FIREWALL_APPROVED",
        "FIREWALL_BLOCKED",
        "ESCALATION_REQUIRED",
        "USDC_PAID",
        "REPORT_ANCHORED",
      ],
      required: true,
    },
    title: { type: String, required: true },
    detail: { type: String, default: "" },
    amountUsdc: { type: Number, default: null },
    txHash: { type: String, default: null },
    baseScanUrl: { type: String, default: null },
    timestamp: { type: String, required: true },
  },
  { _id: false }
);

const sessionSchema = new mongoose.Schema(
  {
    sessionId: { type: String, required: true, unique: true, index: true },
    userId: { type: String, default: null, index: true },
    userEmail: { type: String, default: null },
    status: {
      type: String,
      enum: ["RUNNING", "COMPLETED", "AWAITING_APPROVAL", "FAILED"],
      default: "RUNNING",
    },
    prompt: { type: String, required: true },
    ragContext: { type: String, default: "" },
    maxBudgetUsdc: { type: Number, required: true },
    autoApproveLimitUsdc: { type: Number, required: true },
    spentUsdc: { type: Number, default: 0 },
    simulateAttack: { type: Boolean, default: false },
    pendingApproval: { type: mongoose.Schema.Types.Mixed, default: null },
    steps: { type: [stepSchema], default: [] },
    paymentTxHashes: { type: [String], default: [] },
    conversationState: { type: mongoose.Schema.Types.Mixed, default: [] },
    finalReport: { type: String, default: "" },
    reportHash: { type: String, default: null },
    anchorTxHash: { type: String, default: null },
    anchorBaseScanUrl: { type: String, default: null },
    error: { type: String, default: null },
  },
  { timestamps: true }
);

const SessionModel =
  mongoose.models.Session || mongoose.model("Session", sessionSchema);

// In-memory fallback store
const memoryStore = new Map();

function clonePlain(obj) {
  return structuredClone(obj);
}

export async function createSession(data) {
  const now = new Date().toISOString();
  const initial = {
    sessionId: data.sessionId,
    userId: data.userId ?? null,
    userEmail: data.userEmail ?? null,
    status: data.status || "RUNNING",
    prompt: data.prompt,
    ragContext: data.ragContext || "",
    maxBudgetUsdc: Number(data.maxBudgetUsdc),
    autoApproveLimitUsdc: Number(data.autoApproveLimitUsdc),
    spentUsdc: Number(data.spentUsdc || 0),
    simulateAttack: Boolean(data.simulateAttack),
    pendingApproval: data.pendingApproval ?? null,
    steps: data.steps || [],
    paymentTxHashes: data.paymentTxHashes || [],
    conversationState: data.conversationState || [],
    finalReport: data.finalReport || "",
    reportHash: data.reportHash ?? null,
    anchorTxHash: data.anchorTxHash ?? null,
    anchorBaseScanUrl: data.anchorBaseScanUrl ?? null,
    error: data.error ?? null,
    createdAt: now,
    updatedAt: now,
  };

  if (isDbConnected()) {
    const doc = await SessionModel.create(initial);
    return doc.toObject();
  }

  memoryStore.set(initial.sessionId, clonePlain(initial));
  return clonePlain(initial);
}

export async function getSessionById(sessionId) {
  if (isDbConnected()) {
    const doc = await SessionModel.findOne({ sessionId }).lean();
    return doc || null;
  }

  const entry = memoryStore.get(sessionId);
  return entry ? clonePlain(entry) : null;
}

export async function saveSession(session) {
  session.updatedAt = new Date().toISOString();

  if (isDbConnected()) {
    const updated = await SessionModel.findOneAndUpdate(
      { sessionId: session.sessionId },
      { $set: session },
      { new: true, upsert: true }
    ).lean();
    return updated;
  }

  memoryStore.set(session.sessionId, clonePlain(session));
  return clonePlain(session);
}

export async function listSessions(userId = null) {
  if (isDbConnected()) {
    const query = userId ? { userId } : {};
    return SessionModel.find(query).sort({ createdAt: -1 }).lean();
  }

  return Array.from(memoryStore.values())
    .filter((s) => !userId || s.userId === userId)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .map(clonePlain);
}

export function sanitizeSessionForApi(session) {
  if (!session) return null;
  return {
    sessionId: session.sessionId,
    userId: session.userId || null,
    userEmail: session.userEmail || null,
    status: session.status,
    prompt: session.prompt,
    maxBudgetUsdc: session.maxBudgetUsdc,
    autoApproveLimitUsdc: session.autoApproveLimitUsdc,
    spentUsdc: Number((session.spentUsdc || 0).toFixed(6)),
    simulateAttack: Boolean(session.simulateAttack),
    pendingApproval: session.pendingApproval || null,
    steps: session.steps || [],
    paymentTxHashes: session.paymentTxHashes || [],
    finalReport: session.finalReport || "",
    reportHash: session.reportHash || null,
    anchorTxHash: session.anchorTxHash || null,
    anchorBaseScanUrl: session.anchorBaseScanUrl || null,
    error: session.error || null,
    createdAt: session.createdAt,
    updatedAt: session.updatedAt,
  };
}
