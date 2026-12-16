import "dotenv/config";
import cors from "cors";
import express from "express";
import { connectDB, getDbError, isDbConnected } from "./config/db.js";
import agentRoutes from "./routes/agentRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import chatRoutes from "./routes/chatRoutes.js";
import dataRoutes from "./routes/dataRoutes.js";
import reportRoutes from "./routes/reportRoutes.js";
import workspaceRoutes from "./routes/workspaceRoutes.js";
import { ensureDemoUser, optionalAuthMiddleware } from "./services/authService.js";

const app = express();
const PORT = Number(process.env.PORT || 5000);

function normalizeOrigin(value) {
  return String(value || "")
    .trim()
    .replace(/^["']|["']$/g, "")
    .replace(/\/+$/, "");
}

const DEFAULT_ALLOWED_ORIGINS = [
  "http://localhost:8080",
  "http://localhost:5173",
  "http://localhost:3000",
  "https://thryvora.vercel.app",
];

const envOrigins = (
  process.env.FRONTEND_ORIGIN ||
  process.env.CORS_ORIGIN ||
  ""
)
  .split(",")
  .map(normalizeOrigin)
  .filter(Boolean);

const allowedOrigins = Array.from(
  new Set([...DEFAULT_ALLOWED_ORIGINS, ...envOrigins])
);

const corsOptions = {
  origin(origin, callback) {
    if (!origin) return callback(null, true);
    const cleanOrigin = normalizeOrigin(origin);
    if (
      allowedOrigins.includes("*") ||
      allowedOrigins.includes(cleanOrigin) ||
      /^https:\/\/thryvora(-[a-z0-9-]+)?\.vercel\.app$/i.test(cleanOrigin)
    ) {
      return callback(null, true);
    }
    return callback(null, false);
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "x-payment-tx"],
};

app.use(cors(corsOptions));
app.options("*", cors(corsOptions));
app.use(express.json({ limit: "2mb" }));

app.get("/health", (req, res) => {
  const connected = isDbConnected();
  res.json({
    status: "ok",
    service: "GuardPay AI Backend",
    persistence: connected ? "mongodb" : "in-memory",
    dbError: connected ? null : getDbError(),
    chainId: Number(process.env.CHAIN_ID || 84532),
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/workspace", workspaceRoutes);
app.use("/api", optionalAuthMiddleware, agentRoutes);
app.use("/api/data", dataRoutes);
app.use("/api/reports", reportRoutes);

app.use((req, res) => {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
});

app.use((err, req, res, _next) => {
  const status = err.statusCode || 500;
  console.error(`[Error ${status}] ${req.method} ${req.originalUrl}:`, err.message);
  res.status(status).json({
    error: err.message || "Internal server error",
  });
});

async function start() {
  await connectDB();
  await ensureDemoUser();
  app.listen(PORT, () => {
    console.log(`[GuardPay AI] Server listening on http://localhost:${PORT}`);
    console.log(`[GuardPay AI] CORS allowed origins: ${allowedOrigins.join(", ")}`);
  });
}

start();
