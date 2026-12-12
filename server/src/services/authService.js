import crypto from "node:crypto";
import { createUser, findUserByEmail, findUserById } from "../models/User.js";

const EPHEMERAL_FALLBACK_SECRET = crypto.randomBytes(32).toString("hex");
const TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

function getAuthSecret() {
  return process.env.AUTH_SECRET?.trim() || EPHEMERAL_FALLBACK_SECRET;
}

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(String(password), salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(":")) return false;
  const [salt, keyHex] = storedHash.split(":");
  if (!salt || !keyHex) return false;
  const derivedBuf = crypto.scryptSync(String(password), salt, 64);
  const storedBuf = Buffer.from(keyHex, "hex");
  if (derivedBuf.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derivedBuf, storedBuf);
}

function base64UrlEncode(input) {
  return Buffer.from(input).toString("base64url");
}

function base64UrlDecode(input) {
  return Buffer.from(input, "base64url").toString("utf8");
}

export function signAuthToken(user) {
  const nowSec = Math.floor(Date.now() / 1000);
  const payload = {
    sub: user.userId,
    email: user.email,
    isDemo: Boolean(user.isDemo),
    iat: nowSec,
    exp: nowSec + TOKEN_TTL_SECONDS,
  };
  const encodedPayload = base64UrlEncode(JSON.stringify(payload));
  const signature = crypto
    .createHmac("sha256", getAuthSecret())
    .update(encodedPayload)
    .digest("base64url");
  return `${encodedPayload}.${signature}`;
}

export function verifyAuthToken(token) {
  if (!token || typeof token !== "string" || !token.includes(".")) return null;
  const [encodedPayload, signature] = token.split(".");
  if (!encodedPayload || !signature) return null;

  const expectedSig = crypto
    .createHmac("sha256", getAuthSecret())
    .update(encodedPayload)
    .digest("base64url");

  const sigBuf = Buffer.from(signature);
  const expectedBuf = Buffer.from(expectedSig);
  if (
    sigBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(sigBuf, expectedBuf)
  ) {
    return null;
  }

  try {
    const payload = JSON.parse(base64UrlDecode(encodedPayload));
    if (!payload?.sub || !payload?.exp) return null;
    if (Math.floor(Date.now() / 1000) > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

export function getDemoCredentials() {
  return {
    name: process.env.DEMO_USER_NAME?.trim() || "Demo Reviewer",
    email: (process.env.DEMO_USER_EMAIL?.trim() || "demo@thryvora.ai").toLowerCase(),
    password: process.env.DEMO_USER_PASSWORD?.trim() || "DemoPass@123",
  };
}

export async function ensureDemoUser() {
  const demo = getDemoCredentials();
  const existing = await findUserByEmail(demo.email);
  if (existing) return existing;

  const created = await createUser({
    name: demo.name,
    email: demo.email,
    passwordHash: hashPassword(demo.password),
    isDemo: true,
  });
  console.log(`[Auth] Seeded demo account: ${created.email}`);
  return created;
}

function extractBearerToken(req) {
  const header = req.headers.authorization;
  if (!header || typeof header !== "string") return null;
  const [scheme, token] = header.split(" ");
  if (scheme?.toLowerCase() !== "bearer" || !token) return null;
  return token.trim();
}

export async function optionalAuthMiddleware(req, _res, next) {
  const token = extractBearerToken(req);
  if (!token) {
    req.user = null;
    return next();
  }

  const payload = verifyAuthToken(token);
  if (!payload) {
    req.user = null;
    return next();
  }

  try {
    const user = await findUserById(payload.sub);
    req.user = user || null;
  } catch {
    req.user = null;
  }
  return next();
}

export async function authMiddleware(req, res, next) {
  const token = extractBearerToken(req);
  if (!token) {
    return res.status(401).json({ error: "Authentication required" });
  }

  const payload = verifyAuthToken(token);
  if (!payload) {
    return res.status(401).json({ error: "Invalid or expired session token" });
  }

  const user = await findUserById(payload.sub);
  if (!user) {
    return res.status(401).json({ error: "User account not found" });
  }

  req.user = user;
  return next();
}
