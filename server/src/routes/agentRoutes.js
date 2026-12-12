import { Router } from "express";
import {
  getSessionById,
  listSessions,
  sanitizeSessionForApi,
} from "../models/Session.js";
import {
  approveAndResumeSession,
  runAgentSession,
} from "../services/agentOrchestrator.js";
import { getWalletOverview } from "../services/web3Service.js";

const router = Router();

/**
 * 1. GET /api/wallet
 */
router.get("/wallet", async (req, res, next) => {
  try {
    const overview = await getWalletOverview();
    res.json(overview);
  } catch (err) {
    next(err);
  }
});

/**
 * 2. POST /api/agent/run
 */
router.post("/agent/run", async (req, res, next) => {
  try {
    const {
      prompt,
      maxBudgetUsdc = 0.5,
      autoApproveLimitUsdc = 0.2,
      simulateAttack = false,
    } = req.body || {};

    if (!prompt || typeof prompt !== "string" || !prompt.trim()) {
      return res.status(400).json({ error: "prompt is required" });
    }

    const parsedBudget = Number(maxBudgetUsdc);
    const parsedAutoLimit = Number(autoApproveLimitUsdc);
    if (Number.isNaN(parsedBudget) || parsedBudget <= 0) {
      return res
        .status(400)
        .json({ error: "maxBudgetUsdc must be a positive number" });
    }
    if (Number.isNaN(parsedAutoLimit) || parsedAutoLimit < 0) {
      return res
        .status(400)
        .json({ error: "autoApproveLimitUsdc must be a non-negative number" });
    }

    const session = await runAgentSession({
      prompt: prompt.trim(),
      maxBudgetUsdc: parsedBudget,
      autoApproveLimitUsdc: parsedAutoLimit,
      simulateAttack: Boolean(simulateAttack),
      userId: req.user?.userId || null,
      userEmail: req.user?.email || null,
    });

    return res.status(200).json(sanitizeSessionForApi(session));
  } catch (err) {
    next(err);
  }
});

/**
 * 3. POST /api/agent/approve
 */
router.post("/agent/approve", async (req, res, next) => {
  try {
    const { sessionId, approved } = req.body || {};

    if (!sessionId || typeof sessionId !== "string") {
      return res.status(400).json({ error: "sessionId is required" });
    }
    if (typeof approved !== "boolean") {
      return res
        .status(400)
        .json({ error: "approved must be a boolean (true or false)" });
    }

    const session = await approveAndResumeSession({
      sessionId: sessionId.trim(),
      approved,
    });

    return res.status(200).json(sanitizeSessionForApi(session));
  } catch (err) {
    next(err);
  }
});

/**
 * 4a. GET /api/agent/sessions
 */
router.get("/agent/sessions", async (req, res, next) => {
  try {
    const sessions = await listSessions(req.user?.userId || null);
    res.json({ sessions: sessions.map(sanitizeSessionForApi) });
  } catch (err) {
    next(err);
  }
});

/**
 * 4b. GET /api/agent/sessions/:sessionId
 */
router.get("/agent/sessions/:sessionId", async (req, res, next) => {
  try {
    const session = await getSessionById(req.params.sessionId);
    if (!session) {
      return res.status(404).json({ error: "Session not found" });
    }
    return res.json(sanitizeSessionForApi(session));
  } catch (err) {
    next(err);
  }
});

export default router;
