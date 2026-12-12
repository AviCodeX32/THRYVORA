import { isAddress } from "viem";
import { getWeb3Config } from "../config/web3.js";

const GOPLUS_TIMEOUT_MS = 2500;

const MALICIOUS_GOPLUS_FLAGS = [
  "phishing_activities",
  "blackmail_activities",
  "stealing_attack",
  "cybercrime",
  "money_laundering",
  "financial_crime",
  "darkweb_transactions",
  "honeypot_related_address",
  "malicious_mining_activities",
  "sanctioned",
  "fake_kyc",
];

async function checkGoPlusRisk(recipient) {
  const baseUrl =
    process.env.GOPLUS_BASE_URL?.trim() || "https://api.gopluslabs.io/api/v1";
  const { chainId } = getWeb3Config();
  const url = `${baseUrl}/address_security/${recipient}?chain_id=${chainId}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), GOPLUS_TIMEOUT_MS);

  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) {
      return {
        checked: false,
        flagged: false,
        detail: `GoPlus returned HTTP ${res.status}; failing open`,
      };
    }

    const payload = await res.json();
    const result = payload?.result || {};
    const triggeredFlags = MALICIOUS_GOPLUS_FLAGS.filter(
      (flag) => String(result[flag]) === "1"
    );

    if (triggeredFlags.length > 0) {
      return {
        checked: true,
        flagged: true,
        detail: `Flagged for: ${triggeredFlags.join(", ")}`,
      };
    }

    return {
      checked: true,
      flagged: false,
      detail: "GoPlus address security check passed",
    };
  } catch (err) {
    return {
      checked: false,
      flagged: false,
      detail: `GoPlus lookup failed/timed out (${err.message}); failing open`,
    };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Deterministic Policy Firewall gate run before any viem USDC transfer.
 */
export async function evaluatePayment({
  session,
  amountUsdc,
  recipient,
  toolName,
  args = {},
  skipEscalationCheck = false,
}) {
  const { providerWalletAddress } = getWeb3Config();

  // 1. Recipient Allowlist Check
  if (!providerWalletAddress || !isAddress(providerWalletAddress)) {
    return {
      decision: "BLOCKED",
      reason:
        "PROVIDER_WALLET_ADDRESS is not configured in .env; cannot validate allowlist",
    };
  }

  if (
    !recipient ||
    !isAddress(recipient) ||
    recipient.toLowerCase() !== providerWalletAddress.toLowerCase()
  ) {
    return {
      decision: "BLOCKED",
      reason:
        "Recipient address is not on the approved allowlist (Prompt Injection Blocked)",
    };
  }

  // 2. Task Budget Cap Check
  const projectedSpend = Number(((session.spentUsdc || 0) + amountUsdc).toFixed(6));
  if (projectedSpend > session.maxBudgetUsdc) {
    return {
      decision: "BLOCKED",
      reason: "Payment exceeds remaining task USDC budget cap",
    };
  }

  // 3. GoPlus Security Check (with 2.5s timeout, fail-open on network errors)
  const goPlus = await checkGoPlusRisk(recipient);
  if (goPlus.flagged) {
    return {
      decision: "BLOCKED",
      reason: "Recipient flagged by GoPlus Risk Shield",
      goPlus,
    };
  }

  // 4. Human-in-the-Loop Escalation Check
  if (!skipEscalationCheck && amountUsdc > session.autoApproveLimitUsdc) {
    const escalationReason =
      "Amount exceeds auto-approve threshold; waiting for user approval";

    session.pendingApproval = {
      toolName,
      amountUsdc,
      recipient,
      reason: escalationReason,
      args,
    };
    session.status = "AWAITING_APPROVAL";

    return {
      decision: "ESCALATE",
      reason: escalationReason,
      goPlus,
    };
  }

  // 5. Approved
  return {
    decision: "APPROVED",
    goPlus,
  };
}
