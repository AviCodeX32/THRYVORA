import { Router } from "express";
import {
  deleteChatThread,
  listChatThreads,
  upsertChatThread,
} from "../models/ChatThread.js";
import { authMiddleware } from "../services/authService.js";

const router = Router();

router.use(authMiddleware);

/**
 * GET /api/chat/threads — List persisted AI chat threads for authenticated user
 */
router.get("/threads", async (req, res, next) => {
  try {
    const threads = await listChatThreads(req.user.userId);
    res.json({ threads });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/chat/threads — Create or update a chat thread in DB
 */
router.post("/threads", async (req, res, next) => {
  try {
    const { threadId, title, messages } = req.body || {};
    const thread = await upsertChatThread({
      threadId,
      userId: req.user.userId,
      title,
      messages,
    });
    res.status(200).json({ thread });
  } catch (err) {
    next(err);
  }
});

/**
 * PUT /api/chat/threads/:threadId — Update an existing chat thread in DB
 */
router.put("/threads/:threadId", async (req, res, next) => {
  try {
    const { title, messages } = req.body || {};
    const thread = await upsertChatThread({
      threadId: req.params.threadId,
      userId: req.user.userId,
      title,
      messages,
    });
    res.json({ thread });
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/chat/threads/:threadId — Delete a chat thread from DB
 */
router.delete("/threads/:threadId", async (req, res, next) => {
  try {
    const deleted = await deleteChatThread(req.params.threadId, req.user.userId);
    res.json({ deleted });
  } catch (err) {
    next(err);
  }
});

export default router;
