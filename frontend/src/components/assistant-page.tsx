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
} from "lucide-react";
import { Button } from "./ui/button";
import { AppShell } from "./app-shell";
import { DemoNotice, MerchantIcon, Status, ReviewDialog } from "./payment-ui";
import { useDemo } from "./demo-provider";
import { simulateProposal, money, type Proposal } from "@/lib/mock-data";
import type { Decision } from "@/lib/auto-approval";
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
}
const prompts = [
  "Book a cab to the airport for tomorrow.",
  "Pay ₹430 for my online shopping order.",
  "Find me a suitable hotel under ₹3,000.",
];
export function AssistantPage() {
  const { processProposal, proposals, limits } = useDemo();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [review, setReview] = useState<Proposal | null>(null);
  const [archive, setArchive] = useState<{ title: string; messages: Message[] }[]>([]);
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
  const submit = (text: string) => {
    if (!text.trim() || busy) return;
    setMessages((prev) => [...prev, { id: Date.now(), role: "user", text }]);
    setInput("");
    setBusy(true);
    timer.current = setTimeout(() => {
      const payment = /pay|book|cab|hotel|order|shopping|food|ride|airport|₹/i.test(text);
      const p = payment
        ? simulateProposal(text, `PRP-${Date.now().toString().slice(-6)}`)
        : undefined;
      const d = p ? processProposal(p) : undefined;
      setMessages((prev) => [
        ...prev,
        p && d
          ? {
              id: Date.now(),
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
              id: Date.now(),
              role: "assistant",
              text: "I can help prepare demo proposals for shopping, food, travel, and bills. Tell me what you need and your budget. I never access credentials or move money.",
            },
      ]);
      setBusy(false);
    }, 1100);
  };
  const newChat = () => {
    if (busy) return;
    if (messages.length)
      setArchive((prev) => [{ title: messages[0]?.text ?? "Conversation", messages }, ...prev]);
    setMessages([]);
  };
  return (
    <AppShell>
      <div className="mb-6">
        <div className="eyebrow mb-2">Delegate the task. Keep the control.</div>
        <h1 className="text-[28px] font-semibold">AI Assistant</h1>
        <p className="text-muted-foreground mt-2 text-sm">
          Your intent becomes a proposal. Never an automatic payment.
        </p>
      </div>
      <DemoNotice />
      <div className="grid lg:grid-cols-[205px_1fr] gap-5 mt-6">
        <aside className="hidden lg:block border-r border-border pr-5">
          <Button variant="outline" className="w-full mb-6" onClick={newChat} disabled={busy}>
            <Plus />
            New conversation
          </Button>
          <div className="eyebrow mb-4">Conversations</div>
          <div className="flex items-center gap-2 p-3 rounded-md bg-secondary text-primary text-xs mb-3">
            <MessageSquare size={15} />
            Current conversation
          </div>
          {archive.map((a, i) => (
            <Button
              key={i}
              variant="ghost"
              className="w-full justify-start text-xs truncate mb-2"
              onClick={() => {
                setMessages(a.messages);
                setArchive((prev) => prev.filter((_, j) => j !== i));
              }}
            >
              <MessageSquare />
              <span className="truncate">{a.title}</span>
            </Button>
          ))}
          <p className="subtext mt-8 text-[10px]">
            Simulated responses
            <br />
            No AI service connected
          </p>
        </aside>
        <section className="min-w-0">
          <div className="flex justify-between items-center border-b border-border pb-4">
            <div className="flex items-center gap-3">
              <span className="icon-box teal">
                <Sparkles size={18} />
              </span>
              <div>
                <h2 className="text-sm font-semibold">THRYVORA Agent</h2>
                <p className="subtext text-[10px]">Mock assistant · Your approval required</p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              title="Clear conversation"
              aria-label="Clear conversation"
              disabled={busy}
              onClick={() => setMessages([])}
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
                  A ride, a purchase, a stay. You decide what happens next.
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
                    {m.role === "user" ? "YOU" : "THRYVORA AGENT"}
                  </div>
                  <p className="text-sm">{m.text}</p>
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
                Preparing your demo proposal…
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
              placeholder="Tell me what you need…"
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
            AI proposes. Independent permission checks. You authorise. Simulation only.
          </p>
        </section>
      </div>
      <ReviewDialog proposal={review} onClose={() => setReview(null)} />
    </AppShell>
  );
}
