import { Router } from "express";
import {
  createUser,
  findUserByEmail,
  sanitizeUser,
  updateUserById,
} from "../models/User.js";
import {
  authMiddleware,
  ensureDemoUser,
  hashPassword,
  signAuthToken,
  verifyPassword,
} from "../services/authService.js";

const router = Router();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * POST /api/auth/register — Email & password registration stored in DB
 */
router.post("/register", async (req, res, next) => {
  try {
    const { name, email, password } = req.body || {};
    const trimmedName = String(name || "").trim();
    const normalizedEmail = String(email || "").trim().toLowerCase();
    const rawPassword = String(password || "");

    if (!trimmedName) {
      return res.status(400).json({ error: "Full name is required" });
    }
    if (!EMAIL_RE.test(normalizedEmail)) {
      return res.status(400).json({ error: "Valid email address is required" });
    }
    if (rawPassword.length < 6) {
      return res
        .status(400)
        .json({ error: "Password must be at least 6 characters" });
    }

    const existing = await findUserByEmail(normalizedEmail);
    if (existing) {
      return res
        .status(409)
        .json({ error: "An account with this email already exists" });
    }

    const user = await createUser({
      name: trimmedName,
      email: normalizedEmail,
      passwordHash: hashPassword(rawPassword),
      isDemo: false,
    });

    const token = signAuthToken(user);
    return res.status(201).json({ token, user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/auth/login — Email & password sign-in
 */
router.post("/login", async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    const normalizedEmail = String(email || "").trim().toLowerCase();
    const rawPassword = String(password || "");

    if (!EMAIL_RE.test(normalizedEmail) || !rawPassword) {
      return res
        .status(400)
        .json({ error: "Email and password are required" });
    }

    const user = await findUserByEmail(normalizedEmail);
    if (!user || !verifyPassword(rawPassword, user.passwordHash)) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const token = signAuthToken(user);
    return res.json({ token, user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/auth/demo — Instant demo account login (auto-seeded in DB)
 */
router.post("/demo", async (_req, res, next) => {
  try {
    const demoUser = await ensureDemoUser();
    const token = signAuthToken(demoUser);
    return res.json({ token, user: sanitizeUser(demoUser) });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/auth/me — Current authenticated user
 */
router.get("/me", authMiddleware, (req, res) => {
  res.json({ user: sanitizeUser(req.user) });
});

/**
 * PUT /api/auth/profile — Persist profile name/email updates in DB
 */
router.put("/profile", authMiddleware, async (req, res, next) => {
  try {
    const { name, email } = req.body || {};
    const updates = {};

    if (typeof name === "string" && name.trim()) {
      updates.name = name.trim();
    }
    if (typeof email === "string" && email.trim()) {
      const normalized = email.trim().toLowerCase();
      if (!EMAIL_RE.test(normalized)) {
        return res.status(400).json({ error: "Invalid email address" });
      }
      if (normalized !== req.user.email) {
        const clash = await findUserByEmail(normalized);
        if (clash) {
          return res.status(409).json({ error: "Email already in use" });
        }
        updates.email = normalized;
      }
    }

    const updated = await updateUserById(req.user.userId, updates);
    return res.json({ user: sanitizeUser(updated) });
  } catch (err) {
    next(err);
  }
});

/**
 * PUT /api/auth/permissions — Persist user spending limits in DB
 */
router.put("/permissions", authMiddleware, async (req, res, next) => {
  try {
    const limits = req.body?.limits;
    if (!limits || typeof limits !== "object") {
      return res.status(400).json({ error: "limits object is required" });
    }
    const merged = { ...(req.user.limits || {}), ...limits };
    const updated = await updateUserById(req.user.userId, { limits: merged });
    return res.json({ user: sanitizeUser(updated) });
  } catch (err) {
    next(err);
  }
});

export default router;
