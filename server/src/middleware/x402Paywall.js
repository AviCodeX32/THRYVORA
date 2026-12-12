import { getWeb3Config } from "../config/web3.js";
import { verifyUsdcPaymentTx } from "../services/web3Service.js";

// Tracks redeemed payment transaction hashes to prevent replay attacks
const usedTxHashes = new Set();

export function x402Paywall(priceUsdc) {
  return async function x402Middleware(req, res, next) {
    const { usdcAddress, chainId, providerWalletAddress } = getWeb3Config();

    const quotePayload = {
      error: "Payment Required",
      protocol: "x402",
      priceUsdc,
      asset: usdcAddress,
      chainId,
      payTo: providerWalletAddress,
      endpoint: req.originalUrl,
    };

    const txHash = req.headers["x-payment-tx"];
    if (!txHash || typeof txHash !== "string") {
      return res.status(402).json(quotePayload);
    }

    const normalizedHash = txHash.trim().toLowerCase();
    if (usedTxHashes.has(normalizedHash)) {
      return res.status(402).json({
        ...quotePayload,
        error: "Payment transaction has already been redeemed",
      });
    }

    if (!providerWalletAddress) {
      return res.status(500).json({
        error:
          "PROVIDER_WALLET_ADDRESS is not configured in .env; cannot verify HTTP 402 payment.",
      });
    }

    const verification = await verifyUsdcPaymentTx({
      txHash: txHash.trim(),
      minAmountUsdc: priceUsdc,
      expectedRecipient: providerWalletAddress,
    });

    if (!verification.verified) {
      return res.status(402).json({
        ...quotePayload,
        error: "Invalid or unverified payment transaction",
        detail: verification.reason,
      });
    }

    usedTxHashes.add(normalizedHash);
    req.x402Payment = verification;
    return next();
  };
}
