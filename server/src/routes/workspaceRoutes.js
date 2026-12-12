import { Router } from "express";
import {
  getWorkspaceState,
  upsertWorkspaceState,
} from "../models/WorkspaceState.js";
import { authMiddleware } from "../services/authService.js";

const router = Router();

router.use(authMiddleware);

/**
 * GET /api/workspace — Fetch persisted proposals, transactions, limits, rules, audit & preferences
 */
router.get("/", async (req, res, next) => {
  try {
    const workspace = await getWorkspaceState(req.user.userId);
    res.json({ workspace });
  } catch (err) {
    next(err);
  }
});

/**
 * PUT /api/workspace — Persist workspace state in DB
 */
router.put("/", async (req, res, next) => {
  try {
    const workspace = await upsertWorkspaceState(
      req.user.userId,
      req.body || {}
    );
    res.json({ workspace });
  } catch (err) {
    next(err);
  }
});

export default router;
