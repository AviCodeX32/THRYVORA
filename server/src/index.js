import "dotenv/config";
import cors from "cors";
import express from "express";
import { connectDB, isDbConnected } from "./config/db.js";
import agentRoutes from "./routes/agentRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import chatRoutes from "./routes/chatRoutes.js";
import dataRoutes from "./routes/dataRoutes.js";
import reportRoutes from "./routes/reportRoutes.js";
import workspaceRoutes from "./routes/workspaceRoutes.js";
import { ensureDemoUser, optionalAuthMiddleware } from "./services/authService.js";

const app = express();
const PORT = Number(process.env.PORT || 5000);
const allowedOrigins = (
  process.env.FRONTEND_ORIGIN?.trim() || "http://localhost:8080,http://localhost:5173,http://localhost:3000"
)
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`CORS origin not allowed: ${origin}`));
    },
    credentials: true,
  })
);
app.use(express.json({ limit: "2mb" }));

app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    service: "GuardPay AI Backend",
    persistence: isDbConnected() ? "mongodb" : "in-memory",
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
