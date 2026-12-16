import { useEffect, useRef, useState } from "react";
import {
  Sparkles,
  Send,
  Trash2,
  Plus,
  MessageSquare,
  ShieldCheck,
  ArrowUpRight,
  LoaderCircle,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "./ui/button";
import { Switch } from "./ui/switch";
import { AppShell } from "./app-shell";
import { DemoNotice, MerchantIcon, Status, ReviewDialog } from "./payment-ui";
import { useDemo } from "./demo-provider";
import { simulateProposal, money, type Proposal } from "@/lib/mock-data";
import type { Decision } from "@/lib/auto-approval";
import {
  authStorage,
  chatApi,
  guardPayApi,
  type AgentSession,
  type ChatThreadRecord,
} from "@/lib/api-service";

const outcomeLabel = {
  auto: "Automatically approved (demo)",
  manual: "Requires manual approval",
  blocked: "Blocked by spending policy",
} as const;

interface Message {
  id: number;
  role: "user" | "assistant";
  text: string;
  proposal?: Proposal;
  decision?: Decision;
  liveSession?: AgentSession;
}

const livePrompts = [
  "Get basic token info for ETH and summarize its 24h volume and liquidity.",
  "Check basic token info and pro sentiment for PEPE, then summarize findings.",
  "Purchase the institutional report for ETH and give me a diligence summary.",
];

const demoPrompts = [
  "Book a cab to the airport for tomorrow.",
  "Pay ₹430 for my online shopping order.",
  "Find me a suitable hotel under ₹3,000.",
];

function createLocalThreadId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `thread-${Date.now()}`;
}

export function AssistantPage() {
  const { processProposal, proposals, limits, user } = useDemo();
  const [liveMode, setLiveMode] = useState(true);
  const [simulateAttack, setSimulateAttack] = useState(false);
  const [threadId, setThreadId] = useState<string>(() => createLocalThreadId());
  const [messages, setMessages] = useState<Message[]>([]);
  const [threads, setThreads] = useState<ChatThreadRecord[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [review, setReview] = useState<Proposal | null>(null);
  const end = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages, busy]);

  // Load persisted AI chat history from database on mount / user change
  useEffect(() => {
    setThreads([]);
    setMessages([]);
    setThreadId(createLocalThreadId());
    if (!user?.userId || !authStorage.getToken()) return;
    let active = true;
    chatApi
      .listThreads()
      .then((res) => {
        if (!active) return;
        setThreads(res.threads);
        const latest = res.threads[0];
        if (latest) {
          setThreadId(latest.threadId);
          setMessages((latest.messages as Message[]) || []);
        }
      })
      .catch(() => {
        // Keep local chat usable if backend is offline
      });
    return () => {
      active = false;
    };
  }, [user?.userId]);

  const persistMessagesToDb = async (
    targetThreadId: string,
    nextMessages: Message[],
  ) => {
    if (!authStorage.getToken() || nextMessages.length === 0) return;
    const firstUserMsg = nextMessages.find((m) => m.role === "user");
    const title = firstUserMsg?.text?.slice(0, 80) || "AI Conversation";
    try {
      const { thread } = await chatApi.saveThread({
        threadId: targetThreadId,
        title,
        messages: nextMessages,
      });
      setThreads((prev) => [
        thread,
        ...prev.filter((t) => t.threadId !== thread.threadId),
      ]);
    } catch {
      // Non-fatal if offline
    }
  };

  const submitLive = async (text: string) => {
    const activeThreadId = threadId;
    const withUser: Message[] = [...messages, { id: Date.now(), role: "user", text }];
    setMessages(withUser);
    setInput("");
    setBusy(true);
    void persistMessagesToDb(activeThreadId, withUser);

    try {
      const session = await guardPayApi.runAgent({
        prompt: text,
        maxBudgetUsdc: 0.5,
        autoApproveLimitUsdc: 0.2,
        simulateAttack,
      });

      const assistantText =
        session.status === "AWAITING_APPROVAL"
          ? `Payment escalated for approval: ${session.pendingApproval?.toolName} ($${session.pendingApproval?.amountUsdc} USDC).`
          : session.status === "FAILED"
            ? session.finalReport
              ? `${session.finalReport}\n\n[Onchain Notice: ${session.error}]`
              : `Agent stopped with real backend error: ${session.error}`
            : session.finalReport || "Session completed.";

      const updatedMessages: Message[] = [
        ...withUser,
        {
          id: Date.now() + 1,
          role: "assistant",
          text: assistantText,
          liveSession: session,
        },
      ];
      setMessages(updatedMessages);
      await persistMessagesToDb(activeThreadId, updatedMessages);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to contact GuardPay backend";
      toast.error(msg);
      const updatedMessages: Message[] = [
        ...withUser,
        {
          id: Date.now() + 1,
          role: "assistant",
          text: `Backend error: ${msg}`,
        },
      ];
      setMessages(updatedMessages);
      await persistMessagesToDb(activeThreadId, updatedMessages);
    } finally {
      setBusy(false);
    }
  };

  const handleLiveDecision = async (messageId: number, sessionId: string, approved: boolean) => {
    const activeThreadId = threadId;
    setBusy(true);
    try {
      const updated = await guardPayApi.approveAgent(sessionId, approved);
      setMessages((prev) => {
        const next = prev.map((m) =>
          m.id === messageId
            ? {
                ...m,
                text:
                  updated.status === "FAILED"
                    ? updated.finalReport
                      ? `${updated.finalReport}\n\n[Onchain Notice: ${updated.error}]`
                      : `Agent stopped with real backend error: ${updated.error}`
                    : updated.finalReport || m.text,
                liveSession: updated,
              }
            : m,
        );
        void persistMessagesToDb(activeThreadId, next);
        return next;
      });
      toast[approved ? "success" : "warning"](
        approved ? "Approved and resumed agent." : "Escalated payment rejected.",
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Decision failed");
    } finally {
      setBusy(false);
    }
  };

  const submit = (text: string) => {
    if (!text.trim() || busy) return;
    if (liveMode) {
      void submitLive(text.trim());
      return;
    }

    const activeThreadId = threadId;
    const withUser: Message[] = [...messages, { id: Date.now(), role: "user", text }];
    setMessages(withUser);
    setInput("");
    setBusy(true);
    timer.current = setTimeout(() => {
      const payment = /pay|book|cab|hotel|order|shopping|food|ride|airport|₹/i.test(text);
      const p = payment
        ? simulateProposal(text, `PRP-${Date.now().toString().slice(-6)}`)
        : undefined;
      const d = p ? processProposal(p) : undefined;
      const assistantMsg: Message =
        p && d
          ? {
              id: Date.now() + 1,
              role: "assistant",
              text:
                d.outcome === "auto"
                  ? "I've prepared a demo proposal. It passed every auto-approval rule you set, so your rules approved it. I did not change any permission."
                  : d.outcome === "manual"
                    ? "I've prepared a demo proposal. It doesn't meet all your auto-approval rules, so it needs your manual approval."
                    : "I've prepared a demo proposal, but your spending policy blocks it. I can't override your permissions.",
              proposal: p,
              decision: d,
            }
          : {
              id: Date.now() + 1,
              role: "assistant",
              text: "I can help prepare demo proposals for shopping, food, travel, and bills. Tell me what you need and your budget. I never access credentials or move money.",
            };
      const updated = [...withUser, assistantMsg];
      setMessages(updated);
      void persistMessagesToDb(activeThreadId, updated);
      setBusy(false);
    }, 1100);
  };

  const newChat = () => {
    if (busy) return;
    setThreadId(createLocalThreadId());
    setMessages([]);
  };

  const clearCurrentThread = async () => {
    if (busy) return;
    if (authStorage.getToken()) {
      await chatApi.deleteThread(threadId).catch(() => {});
    }
    setThreads((prev) => prev.filter((t) => t.threadId !== threadId));
    setThreadId(createLocalThreadId());
    setMessages([]);
  };

  const selectThread = (t: ChatThreadRecord) => {
    if (busy) return;
    setThreadId(t.threadId);
    setMessages((t.messages as Message[]) || []);
  };

  const prompts = liveMode ? livePrompts : demoPrompts;

  return (
    <AppShell>
      <div className="flex flex-wrap justify-between items-start gap-4 mb-6">
        <div>
          <div className="eyebrow mb-2">Delegate the task. Keep the control.</div>
          <h1 className="text-[28px] font-semibold">AI Assistant</h1>
          <p className="text-muted-foreground mt-2 text-sm">
            {liveMode
              ? "Connected to GuardPay AI (Gemini + Policy Firewall + Base Sepolia HTTP 402). Chat history is persisted in DB."
              : "Demo proposal simulator. Conversations are saved to your account history."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-2 text-xs cursor-pointer">
            <Switch checked={liveMode} onCheckedChange={setLiveMode} />
            <span>Live GuardPay AI</span>
          </label>
          {liveMode && (
            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <Switch checked={simulateAttack} onCheckedChange={setSimulateAttack} />
              <span>Simulate Attack</span>
            </label>
          )}
        </div>
      </div>
      {!liveMode && <DemoNotice />}
      <div className="grid lg:grid-cols-[225px_1fr] gap-5 mt-6">
        <aside className="hidden lg:block border-r border-border pr-5">
          <Button variant="outline" className="w-full mb-6" onClick={newChat} disabled={busy}>
            <Plus />
            New conversation
          </Button>
          <div className="eyebrow mb-4">Saved Conversations ({threads.length})</div>
          {threads.length === 0 && (
            <div className="flex items-center gap-2 p-3 rounded-md bg-secondary text-primary text-xs mb-3">
              <MessageSquare size={15} />
              Current conversation
            </div>
          )}
          <div className="space-y-1.5 max-h-[420px] overflow-y-auto">
            {threads.map((t) => (
              <Button
                key={t.threadId}
                variant={t.threadId === threadId ? "secondary" : "ghost"}
                className={`w-full justify-start text-xs truncate ${
                  t.threadId === threadId ? "text-primary" : ""
                }`}
                onClick={() => selectThread(t)}
              >
                <MessageSquare size={14} className="shrink-0" />
                <span className="truncate">{t.title}</span>
              </Button>
            ))}
          </div>
          <p className="subtext mt-8 text-[10px]">
            {liveMode ? "Live Gemini + Policy Firewall" : "Simulated responses"}
            <br />
            Saved in database per account
          </p>
        </aside>
        <section className="min-w-0">
          <div className="flex justify-between items-center border-b border-border pb-4">
            <div className="flex items-center gap-3">
              <span className="icon-box teal">
                <Sparkles size={18} />
              </span>
              <div>
                <h2 className="text-sm font-semibold">
                  {liveMode ? "GuardPay AI Agent" : "THRYVORA Agent"}
                </h2>
                <p className="subtext text-[10px]">
                  {liveMode
                    ? "Gemini Flash + RAG · Budget $0.50 USDC · Auto-approve $0.20 USDC"
                    : "Mock assistant · Your approval required"}
                </p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              title="Delete conversation"
              aria-label="Delete conversation"
              disabled={busy}
              onClick={() => void clearCurrentThread()}
            >
              <Trash2 />
            </Button>
          </div>
          <div className="min-h-[420px] max-h-[600px] overflow-y-auto py-7 space-y-5">
            {messages.length === 0 && (
              <div className="text-center pt-12 pb-5">
                <Sparkles className="text-primary mx-auto mb-5" size={36} />
                <h2 className="text-xl font-semibold">What would you like to delegate?</h2>
                <p className="subtext mt-3">
                  {liveMode
                    ? "Ask for token research — Policy Firewall enforces every USDC spend."
                    : "A ride, a purchase, a stay. You decide what happens next."}
                </p>
                <div className="flex flex-col gap-3 max-w-lg mx-auto mt-8">
                  {prompts.map((p) => (
                    <Button
                      key={p}
                      variant="outline"
                      className="h-auto py-4 justify-between text-left whitespace-normal text-xs"
                      onClick={() => submit(p)}
                    >
                      {p}
                      <ArrowUpRight />
                    </Button>
                  ))}
                </div>
              </div>
            )}
            {messages.map((m) => {
              const p = m.proposal ? proposals.find((p) => p.id === m.proposal?.id) : undefined;
              return (
                <div key={m.id} className={`chat-message ${m.role === "user" ? "user" : ""}`}>
                  <div className="text-[10px] text-primary font-semibold mb-2">
                    {m.role === "user" ? "YOU" : liveMode ? "GUARDPAY AI" : "THRYVORA AGENT"}
                  </div>
                  <p className="text-sm whitespace-pre-wrap">{m.text}</p>
                  {m.liveSession && (
                    <div className="mt-4 border-t border-border pt-3 space-y-2 text-xs">
                      <div className="flex flex-wrap justify-between gap-2 text-muted-foreground font-mono text-[11px]">
                        <span>Status: {m.liveSession.status}</span>
                        <span>
                          Spent: ${m.liveSession.spentUsdc} / ${m.liveSession.maxBudgetUsdc} USDC
                        </span>
                      </div>
                      <div className="space-y-1.5">
                        {m.liveSession.steps.map((s) => (
                          <div
                            key={s.stepNumber}
                            className="p-2 rounded border border-border bg-background/40"
                          >
                            <span className="font-mono text-[10px] text-primary mr-2">
                              [{s.type}]
                            </span>
                            <span className="font-medium">{s.title}</span>
                            {s.detail && (
                              <p className="text-[11px] text-muted-foreground mt-0.5">{s.detail}</p>
                            )}
                          </div>
                        ))}
                      </div>
                      {m.liveSession.status === "AWAITING_APPROVAL" && (
                        <div className="flex gap-2 pt-2">
                          <Button
                            size="sm"
                            disabled={busy}
                            onClick={() =>
                              void handleLiveDecision(m.id, m.liveSession!.sessionId, true)
                            }
                          >
                            <CheckCircle2 size={14} /> Approve &amp; Resume
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={busy}
                            onClick={() =>
                              void handleLiveDecision(m.id, m.liveSession!.sessionId, false)
                            }
                          >
                            <XCircle size={14} /> Reject
                          </Button>
                        </div>
                      )}
                    </div>
                  )}
                  {p && (
                    <div className="mt-5 border-t border-border pt-4">
                      <div className="flex justify-between">
                        <div className="flex items-center gap-3">
                          <MerchantIcon merchant={p.merchant} />
                          <div className="text-sm font-semibold">
                            {p.merchant}
                            <p className="subtext">{p.category}</p>
                          </div>
                        </div>
                        <Status status={p.status} />
                      </div>
                      <p className="text-2xl font-semibold my-3">
                        {money(p.amount)} <span className="subtext">INR</span>
                      </p>
                      <p className="text-xs mb-2">{p.description}</p>
                      {m.decision && (
                        <div className="rounded-md border border-border p-3 mb-3 text-xs">
                          <p
                            className={`font-semibold ${m.decision.outcome === "auto" ? "text-primary" : m.decision.outcome === "blocked" ? "text-destructive" : "text-warning"}`}
                          >
                            {outcomeLabel[m.decision.outcome]}
                          </p>
                          <p className="mt-1 text-muted-foreground">{m.decision.reason}</p>
                          <ul className="mt-2 grid sm:grid-cols-2 gap-1">
                            {m.decision.checks.map((c) => (
                              <li
                                key={c.rule}
                                className={c.passed ? "text-primary" : "text-destructive"}
                              >
                                {c.passed ? "✓" : "✕"} {c.rule}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      <p className="subtext">
                        Transaction limit: {money(limits.transaction)} · Available: {money(24580)}
                      </p>
                      {p.status === "Pending" && (
                        <Button className="mt-4" size="sm" onClick={() => setReview(p)}>
                          <ShieldCheck /> Review proposal <ArrowUpRight />
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
            {busy && (
              <div className="chat-message flex items-center gap-3 text-muted-foreground text-xs">
                <LoaderCircle className="animate-spin text-primary" size={16} />
                {liveMode
                  ? "Running Gemini agent & Policy Firewall…"
                  : "Preparing your demo proposal…"}
              </div>
            )}
            <div ref={end} />
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submit(input);
            }}
            className="flex gap-3 border border-border rounded-lg bg-card p-3"
          >
            <input
              aria-label="Message the assistant"
              value={input}
              maxLength={500}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                liveMode
                  ? "Ask GuardPay AI to research a token or test Policy Firewall…"
                  : "Tell me what you need…"
              }
              className="flex-1 min-w-0 border-0 bg-transparent text-sm"
              disabled={busy}
            />
            <Button
              size="icon"
              aria-label="Send message"
              type="submit"
              disabled={!input.trim() || busy}
            >
              {busy ? <LoaderCircle className="animate-spin" /> : <Send />}
            </Button>
          </form>
          <p className="text-[10px] text-muted-foreground text-center mt-3">
            {liveMode
              ? "AI proposes. Policy Firewall gates every USDC transfer. You authorise escalations."
              : "AI proposes. Independent permission checks. You authorise. Simulation only."}
          </p>
        </section>
      </div>
      <ReviewDialog proposal={review} onClose={() => setReview(null)} />
    </AppShell>
  );
}
