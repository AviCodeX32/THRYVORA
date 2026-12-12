import { Router } from "express";
import { getSessionById } from "../models/Session.js";
import { computeReportHash } from "../services/agentOrchestrator.js";
import { verifyReportOnchain } from "../services/web3Service.js";

const router = Router();

/**
 * 5. POST /api/reports/:sessionId/verify
 */
router.post("/:sessionId/verify", async (req, res, next) => {
  try {
    const { sessionId } = req.params;
    const { reportText } = req.body || {};

    if (typeof reportText !== "string") {
      return res.status(400).json({ error: "reportText string is required" });
    }

    const session = await getSessionById(sessionId);
    if (!session) {
      return res.status(404).json({ error: "Session not found" });
    }

    const computedHash = computeReportHash({
      sessionId: session.sessionId,
      prompt: session.prompt,
      paymentTxHashes: session.paymentTxHashes || [],
      finalReport: reportText,
    });

    const onchain = await verifyReportOnchain(session.sessionId, computedHash);

    return res.json({
      isValid: onchain.isValid,
      computedHash,
      onchainHash: onchain.onchainHash,
      anchorTxHash: session.anchorTxHash,
      anchorBaseScanUrl: session.anchorBaseScanUrl,
      message: onchain.isValid
        ? "Report integrity verified on Base Sepolia ReportRegistry."
        : "Tamper detected or proof not anchored: computed SHA-256 hash does not match onchain record.",
    });
  } catch (err) {
    next(err);
  }
});

export default router;
