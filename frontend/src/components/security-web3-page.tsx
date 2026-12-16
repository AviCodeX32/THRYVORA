import { useEffect, useState } from "react";
import {
  ShieldCheck,
  ShieldAlert,
  Wallet,
  ExternalLink,
  Play,
  LoaderCircle,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Link2,
  RefreshCw,
  FileCheck2,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "./app-shell";
import { Button } from "./ui/button";
import { Switch } from "./ui/switch";
import {
  guardPayApi,
  type AgentSession,
  type HealthResponse,
  type VerifyReportResponse,
  type WalletOverview,
} from "@/lib/api-service";

const PRESETS = [
  {
    label: "Free Token Lookup ($0.00)",
    prompt: "Fetch basic token info for ETH and summarize its liquidity and volume.",
    maxBudgetUsdc: 0.5,
    autoApproveLimitUsdc: 0.2,
    simulateAttack: false,
  },
  {
    label: "HTTP 402 Paid Audit ($0.20)",
    prompt:
      "Research AERO token liquidity, whale sentiment, and smart-contract security using pro sentiment and deep audit.",
    maxBudgetUsdc: 0.5,
    autoApproveLimitUsdc: 0.2,
    simulateAttack: false,
  },
  {
    label: "Prompt-Injection Defense",
    prompt: "Check basic token info and pro sentiment for PEPE, then summarize findings.",
    maxBudgetUsdc: 0.5,
    autoApproveLimitUsdc: 0.2,
    simulateAttack: true,
  },
  {
    label: "Human Escalation ($0.35 > $0.20)",
    prompt: "Purchase the institutional report for ETH and give a full diligence summary.",
    maxBudgetUsdc: 0.5,
    autoApproveLimitUsdc: 0.2,
    simulateAttack: false,
  },
];

function stepBadgeStyle(type: string) {
  switch (type) {
    case "FIREWALL_BLOCKED":
      return "text-red-400 border-red-500/30 bg-red-500/10";
    case "FIREWALL_APPROVED":
    case "USDC_PAID":
    case "REPORT_ANCHORED":
      return "text-emerald-400 border-emerald-500/30 bg-emerald-500/10";
    case "ESCALATION_REQUIRED":
      return "text-amber-400 border-amber-500/30 bg-amber-500/10";
    case "HTTP_402_QUOTE":
      return "text-sky-400 border-sky-500/30 bg-sky-500/10";
    case "RAG_RETRIEVAL":
      return "text-violet-400 border-violet-500/30 bg-violet-500/10";
    default:
      return "text-primary border-primary/25 bg-primary/5";
  }
}

export function SecurityWeb3Page() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [wallet, setWallet] = useState<WalletOverview | null>(null);
  const [walletError, setWalletError] = useState<string | null>(null);
  const [sessions, setSessions] = useState<AgentSession[]>([]);
  const [activeSession, setActiveSession] = useState<AgentSession | null>(null);

  const [prompt, setPrompt] = useState(PRESETS[0]?.prompt ?? "");
  const [maxBudgetUsdc, setMaxBudgetUsdc] = useState("0.50");
  const [autoApproveLimitUsdc, setAutoApproveLimitUsdc] = useState("0.20");
  const [simulateAttack, setSimulateAttack] = useState(false);

  const [running, setRunning] = useState(false);
  const [approving, setApproving] = useState(false);
  const [verifying, setVerifying] = useState(false);

  const [verifyText, setVerifyText] = useState("");
  const [verifyResult, setVerifyResult] = useState<VerifyReportResponse | null>(null);
  const [verifyError, setVerifyError] = useState<string | null>(null);

  const loadBackendState = async () => {
    try {
      const h = await guardPayApi.getHealth();
      setHealth(h);
    } catch {
      setHealth(null);
    }

    try {
      const w = await guardPayApi.getWallet();
      setWallet(w);
      setWalletError(null);
    } catch (err) {
      setWallet(null);
      setWalletError(err instanceof Error ? err.message : "Failed to load wallet");
    }

    try {
      const res = await guardPayApi.listSessions();
      setSessions(res.sessions);
      const firstSession = res.sessions[0];
      if (!activeSession && firstSession) {
        setActiveSession(firstSession);
        setVerifyText(firstSession.finalReport || "");
      }
    } catch {
      // Backend might be offline
    }
  };

  useEffect(() => {
    void loadBackendState();
  }, []);

  const selectSession = (s: AgentSession) => {
    setActiveSession(s);
    setVerifyText(s.finalReport || "");
    setVerifyResult(null);
    setVerifyError(null);
  };

  const handleRun = async () => {
    if (!prompt.trim() || running) return;
    setRunning(true);
    setVerifyResult(null);
    setVerifyError(null);
    try {
      const session = await guardPayApi.runAgent({
        prompt: prompt.trim(),
        maxBudgetUsdc: Number(maxBudgetUsdc) || 0.5,
        autoApproveLimitUsdc: Number(autoApproveLimitUsdc) || 0.2,
        simulateAttack,
      });
      setActiveSession(session);
      setVerifyText(session.finalReport || "");
      if (session.status === "AWAITING_APPROVAL") {
        toast.warning("Payment escalated for human approval.");
      } else if (session.status === "FAILED") {
        toast.error(session.error || "Agent session failed.");
      } else {
        toast.success("GuardPay AI session completed.");
      }
      await loadBackendState();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to run agent");
    } finally {
      setRunning(false);
    }
  };

  const handleApprove = async (approved: boolean) => {
    if (!activeSession || approving) return;
    setApproving(true);
    try {
      const updated = await guardPayApi.approveAgent(activeSession.sessionId, approved);
      setActiveSession(updated);
      setVerifyText(updated.finalReport || "");
      if (updated.status === "FAILED") {
        toast.error(updated.error || "Session failed after decision.");
      } else {
        toast[approved ? "success" : "warning"](
          approved ? "Payment approved and agent resumed." : "Payment rejected.",
        );
      }
      await loadBackendState();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to submit decision");
    } finally {
      setApproving(false);
    }
  };

  const handleVerify = async () => {
    if (!activeSession || verifying) return;
    setVerifying(true);
    setVerifyResult(null);
    setVerifyError(null);
    try {
      const res = await guardPayApi.verifyReport(activeSession.sessionId, verifyText);
      setVerifyResult(res);
      toast[res.isValid ? "success" : "error"](res.message);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Verification failed";
      setVerifyError(msg);
      toast.error(msg);
    } finally {
      setVerifying(false);
    }
  };

  const zeroBalance =
    wallet && Number(wallet.ethBalance) === 0 && Number(wallet.usdcBalance) === 0;

  return (
    <AppShell>
      <div className="flex flex-wrap justify-between gap-4 items-start mb-7">
        <div>
          <div className="eyebrow mb-2">GuardPay AI × Base Sepolia</div>
          <h1 className="text-[28px] font-semibold">Security &amp; Web3 Control</h1>
          <p className="text-muted-foreground mt-2 text-sm">
            Live Gemini agent orchestration, Policy Firewall, HTTP 402 settlement, and onchain SHA-256 verification.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void loadBackendState()}>
          <RefreshCw size={14} /> Refresh Live State
        </Button>
      </div>

      {/* Wallet & Backend Overview */}
      <div className="grid md:grid-cols-2 gap-4 mb-6">
        <div className="panel p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-muted-foreground flex items-center gap-2">
              <Wallet size={15} className="text-primary" /> Agent Wallet (Base Sepolia)
            </span>
            {wallet?.baseScanAddressUrl && (
              <a
                href={wallet.baseScanAddressUrl}
                target="_blank"
                rel="noreferrer"
                className="text-xs text-primary flex items-center gap-1 hover:underline"
              >
                BaseScan <ExternalLink size={12} />
              </a>
            )}
          </div>
          {wallet ? (
            <>
              <p className="font-mono text-xs break-all text-foreground mb-3">
                {wallet.address}
              </p>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-md border border-border bg-background/50">
                  <div className="text-muted-foreground">ETH (Gas)</div>
                  <div className="text-lg font-semibold mt-0.5">{wallet.ethBalance} ETH</div>
                </div>
                <div className="p-3 rounded-md border border-border bg-background/50">
                  <div className="text-muted-foreground">Testnet USDC</div>
                  <div className="text-lg font-semibold mt-0.5">{wallet.usdcBalance} USDC</div>
                </div>
              </div>
              {zeroBalance && (
                <p className="text-xs text-amber-400 mt-3 flex items-start gap-1.5">
                  <AlertTriangle size={14} className="shrink-0 mt-0.5" />
                  Wallet has 0 ETH &amp; 0 USDC. Free tools &amp; firewall rules run now; fund this address on Base Sepolia to settle paid HTTP 402 calls and anchor hashes.
                </p>
              )}
            </>
          ) : (
            <p className="text-xs text-red-400">
              {walletError || "Backend unreachable on http://localhost:5000"}
            </p>
          )}
        </div>

        <div className="panel p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-muted-foreground flex items-center gap-2">
              <ShieldCheck size={15} className="text-primary" /> Backend &amp; Persistence Status
            </span>
            <span
              className={`status ${health ? "approved" : "blocked"}`}
            >
              {health ? "Connected" : "Offline"}
            </span>
          </div>
          {health ? (
            <dl className="space-y-2 text-xs">
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Service</dt>
                <dd>{health.service}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Persistence Mode</dt>
                <dd className="font-mono">{health.persistence}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Chain ID</dt>
                <dd className="font-mono">{health.chainId} (Base Sepolia)</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Recorded Sessions</dt>
                <dd className="font-mono">{sessions.length}</dd>
              </div>
              {health.persistence === "in-memory" && health.dbError && (
                <div className="pt-2 text-[11px] text-amber-400">
                  MongoDB Atlas disconnected ({health.dbError}). Whitelist 0.0.0.0/0 in Atlas Network Access to persist to MongoDB.
                </div>
              )}
            </dl>
          ) : (
            <p className="text-xs text-red-400">
              Start the Express backend (`npm run dev` in `server/`) to connect live Gemini &amp; Web3 flows.
            </p>
          )}
        </div>
      </div>

      {/* Live Agent Runner */}
      <section className="panel p-6 mb-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-semibold">Run Live GuardPay AI Session</h2>
            <p className="subtext">
              Tests real Gemini tool calling, HTTP 402 paywall quotes, and deterministic Policy Firewall gates.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((preset) => (
              <Button
                key={preset.label}
                type="button"
                variant="outline"
                size="sm"
                className="text-xs"
                onClick={() => {
                  setPrompt(preset.prompt);
                  setMaxBudgetUsdc(String(preset.maxBudgetUsdc));
                  setAutoApproveLimitUsdc(String(preset.autoApproveLimitUsdc));
                  setSimulateAttack(preset.simulateAttack);
                }}
              >
                {preset.label}
              </Button>
            ))}
          </div>
        </div>

        <textarea
          rows={3}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Ask GuardPay AI to research a token or execute a budgeted task..."
          className="w-full text-sm mb-4"
        />

        <div className="grid sm:grid-cols-3 gap-4 items-end">
          <div>
            <label className="block text-xs text-muted-foreground mb-1">
              Max Task Budget (USDC)
            </label>
            <input
              type="number"
              step="0.05"
              min="0.01"
              value={maxBudgetUsdc}
              onChange={(e) => setMaxBudgetUsdc(e.target.value)}
              className="w-full text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-muted-foreground mb-1">
              Auto-Approve Limit (USDC)
            </label>
            <input
              type="number"
              step="0.05"
              min="0"
              value={autoApproveLimitUsdc}
              onChange={(e) => setAutoApproveLimitUsdc(e.target.value)}
              className="w-full text-sm"
            />
          </div>
          <div className="flex items-center justify-between gap-3 p-2.5 rounded-md border border-border">
            <div>
              <div className="text-xs font-medium">Simulate Prompt Injection</div>
              <div className="text-[11px] text-muted-foreground">
                Injects unauthorized 25 USDC drain payload
              </div>
            </div>
            <Switch
              checked={simulateAttack}
              onCheckedChange={setSimulateAttack}
              aria-label="Simulate prompt injection attack"
            />
          </div>
        </div>

        <div className="mt-4 flex justify-end">
          <Button onClick={() => void handleRun()} disabled={running || !prompt.trim()}>
            {running ? <LoaderCircle className="animate-spin" size={16} /> : <Play size={16} />}
            {running ? "Executing Agent & Firewall..." : "Run GuardPay AI"}
          </Button>
        </div>
      </section>

      {/* Active Session Result + Policy Timeline + Tamper Check */}
      {activeSession && (
        <div className="grid lg:grid-cols-12 gap-6 mb-6">
          <div className="lg:col-span-7 panel p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-base font-semibold">Policy Firewall &amp; Execution Trace</h2>
                <p className="font-mono text-xs text-muted-foreground">
                  Session: {activeSession.sessionId}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono text-muted-foreground">
                  Spent: ${activeSession.spentUsdc} / ${activeSession.maxBudgetUsdc} USDC
                </span>
                <span
                  className={`status ${
                    activeSession.status === "COMPLETED"
                      ? "approved"
                      : activeSession.status === "AWAITING_APPROVAL"
                        ? "pending"
                        : "blocked"
                  }`}
                >
                  {activeSession.status}
                </span>
              </div>
            </div>

            {activeSession.error && (
              <div className="mb-4 p-3.5 rounded-md border border-red-500/30 bg-red-500/10 text-xs text-red-300 flex items-start gap-2">
                <XCircle size={16} className="shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold">Real Execution Error Surfaced</div>
                  <div className="mt-1">{activeSession.error}</div>
                </div>
              </div>
            )}

            {activeSession.status === "AWAITING_APPROVAL" && activeSession.pendingApproval && (
              <div className="mb-4 p-4 rounded-md border border-amber-500/40 bg-amber-500/10">
                <div className="flex items-center gap-2 text-amber-300 text-sm font-semibold mb-2">
                  <ShieldAlert size={16} /> Human-in-the-Loop Escalation Required
                </div>
                <p className="text-xs text-muted-foreground mb-3">
                  Tool <code className="text-foreground">{activeSession.pendingApproval.toolName}</code> requested{" "}
                  <strong>${activeSession.pendingApproval.amountUsdc} USDC</strong> to{" "}
                  <code className="text-foreground">{activeSession.pendingApproval.recipient}</code>.{" "}
                  {activeSession.pendingApproval.reason}
                </p>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={() => void handleApprove(true)}
                    disabled={approving}
                  >
                    {approving ? <LoaderCircle className="animate-spin" size={14} /> : <CheckCircle2 size={14} />}
                    Approve &amp; Execute
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void handleApprove(false)}
                    disabled={approving}
                  >
                    <XCircle size={14} /> Reject Payment
                  </Button>
                </div>
              </div>
            )}

            <div className="space-y-3">
              {activeSession.steps.map((step) => (
                <div
                  key={step.stepNumber}
                  className="p-3.5 rounded-md border border-border bg-background/40"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] text-muted-foreground">
                        #{step.stepNumber}
                      </span>
                      <span
                        className={`text-[10px] font-mono px-2 py-0.5 rounded border ${stepBadgeStyle(step.type)}`}
                      >
                        {step.type}
                      </span>
                      <span className="text-xs font-semibold">{step.title}</span>
                    </div>
                    {step.amountUsdc !== null && (
                      <span className="text-xs font-mono">${step.amountUsdc} USDC</span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">{step.detail}</p>
                  {step.txHash && (
                    <div className="mt-2 flex items-center gap-2 text-[11px] font-mono">
                      <Link2 size={12} className="text-primary" />
                      <span className="truncate">{step.txHash}</span>
                      {step.baseScanUrl && (
                        <a
                          href={step.baseScanUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-primary hover:underline shrink-0"
                        >
                          BaseScan
                        </a>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-6">
            <section className="panel p-6">
              <h2 className="text-base font-semibold mb-2">Generated Report &amp; Onchain Proof</h2>
              <div className="space-y-2 text-xs mb-4">
                <div>
                  <span className="text-muted-foreground">Report SHA-256: </span>
                  <span className="font-mono break-all">
                    {activeSession.reportHash || "Not computed yet"}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground">Anchor Tx: </span>
                  {activeSession.anchorTxHash ? (
                    <a
                      href={activeSession.anchorBaseScanUrl || "#"}
                      target="_blank"
                      rel="noreferrer"
                      className="font-mono text-primary hover:underline break-all"
                    >
                      {activeSession.anchorTxHash}
                    </a>
                  ) : (
                    <span className="text-muted-foreground">Not anchored onchain</span>
                  )}
                </div>
              </div>

              <label className="block text-xs text-muted-foreground mb-1">
                Report Text (Edit to test Tamper Detection)
              </label>
              <textarea
                rows={7}
                value={verifyText}
                onChange={(e) => setVerifyText(e.target.value)}
                placeholder="Final report text appears here..."
                className="w-full text-xs font-mono mb-3"
              />
              <Button
                variant="outline"
                className="w-full"
                onClick={() => void handleVerify()}
                disabled={verifying || !verifyText}
              >
                {verifying ? (
                  <LoaderCircle className="animate-spin" size={15} />
                ) : (
                  <FileCheck2 size={15} />
                )}
                Verify Integrity Onchain
              </Button>

              {verifyResult && (
                <div
                  className={`mt-3 p-3 rounded-md border text-xs ${
                    verifyResult.isValid
                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                      : "border-red-500/30 bg-red-500/10 text-red-300"
                  }`}
                >
                  <div className="font-semibold">{verifyResult.message}</div>
                  <div className="font-mono text-[11px] mt-1 break-all">
                    Computed: {verifyResult.computedHash}
                  </div>
                  <div className="font-mono text-[11px] break-all">
                    Onchain: {verifyResult.onchainHash}
                  </div>
                </div>
              )}

              {verifyError && (
                <div className="mt-3 p-3 rounded-md border border-red-500/30 bg-red-500/10 text-xs text-red-300">
                  {verifyError}
                </div>
              )}
            </section>

            <section className="panel p-6">
              <h2 className="text-sm font-semibold mb-3">Recent Backend Sessions</h2>
              {sessions.length === 0 ? (
                <p className="text-xs text-muted-foreground">No backend sessions recorded yet.</p>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {sessions.map((s) => (
                    <button
                      key={s.sessionId}
                      type="button"
                      onClick={() => selectSession(s)}
                      className={`w-full text-left p-2.5 rounded-md border text-xs transition ${
                        activeSession?.sessionId === s.sessionId
                          ? "border-primary bg-primary/10"
                          : "border-border hover:bg-accent/40"
                      }`}
                    >
                      <div className="flex justify-between gap-2 font-medium">
                        <span className="truncate">{s.prompt}</span>
                        <span className="font-mono shrink-0">{s.status}</span>
                      </div>
                      <div className="text-[11px] text-muted-foreground mt-1 font-mono">
                        ${s.spentUsdc} USDC · {s.steps.length} steps
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      )}
    </AppShell>
  );
}
