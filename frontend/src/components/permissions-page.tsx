import { useState } from "react";
import { toast } from "sonner";
import {
  Save,
  RotateCcw,
  ShieldCheck,
  Plus,
  Trash2,
  AlertTriangle,
  LockKeyhole,
  Zap,
  Pause,
  Play,
} from "lucide-react";
import { AppShell } from "./app-shell";
import { useDemo } from "./demo-provider";
import { Button } from "./ui/button";
import { Switch } from "./ui/switch";
import { categories, defaults, type Limits } from "@/lib/mock-data";
import { MerchantIcon, Status } from "./payment-ui";
import { defaultAutoRules, defaultApprovedMerchants, type AutoRules } from "@/lib/auto-approval";
import { money } from "@/lib/mock-data";
export function PermissionsPage() {
  const {
    limits,
    saveLimits,
    restricted,
    setRestricted,
    enabled,
    setEnabled,
    autoRules,
    setAutoRules,
    setPaused,
    approvedMerchants,
    setApprovedMerchants,
    audit,
    autoSpentToday,
  } = useDemo();
  const [auto, setAuto] = useState<AutoRules>(autoRules);
  const [draft, setDraft] = useState(limits);
  const [cats, setCats] = useState(enabled);
  const [blocked, setBlocked] = useState(restricted);
  const [approved, setApproved] = useState(approvedMerchants);
  const [merchant, setMerchant] = useState("");
  const [kind, setKind] = useState("Approved");
  const [dirty, setDirty] = useState(false);
  const changed = () => setDirty(true);
  const reset = () => {
    setDraft(defaults);
    setCats(categories);
    setBlocked(["Unknown Store"]);
    setApproved(defaultApprovedMerchants);
    setAuto({ ...defaultAutoRules, paused: autoRules.paused });
    changed();
  };
  const save = () => {
    if (Object.values(draft).some((v) => !Number.isFinite(v) || v <= 0)) {
      toast.error("All spending limits must be greater than zero.");
      return;
    }
    if (draft.transaction > draft.daily || draft.daily > draft.monthly) {
      toast.error(
        "Transaction limit must not exceed daily limit, and daily must not exceed monthly.",
      );
      return;
    }
    if (!(auto.maxPerTransaction > 0) || !(auto.maxDaily > 0)) {
      toast.error("Auto-approval limits must be greater than zero.");
      return;
    }
    if (auto.maxPerTransaction > auto.maxDaily || auto.maxPerTransaction > draft.transaction) {
      toast.error(
        "Auto-approval per-payment limit must not exceed its daily budget or your transaction limit.",
      );
      return;
    }
    saveLimits(draft);
    setAutoRules({ ...auto, paused: autoRules.paused });
    setApprovedMerchants(approved);
    setEnabled(cats);
    setRestricted(blocked);
    setDirty(false);
    toast.success("Demo permissions saved. No real payment restrictions were changed.");
  };
  const add = () => {
    const value = merchant.trim();
    if (!value) return;
    if ([...approved, ...blocked].some((m) => m.toLowerCase() === value.toLowerCase())) {
      toast.error("This merchant is already listed.");
      return;
    }
    if (kind === "Approved") setApproved([...approved, value]);
    else setBlocked([...blocked, value]);
    setMerchant("");
    changed();
  };
  return (
    <AppShell>
      <div className="flex flex-wrap items-start justify-between gap-4 mb-7">
        <div>
          <div className="eyebrow mb-2">Guardrails for every intent</div>
          <h1 className="text-[28px] font-semibold">Spending permissions</h1>
          <p className="text-muted-foreground mt-2 text-sm">
            Define what your agent can propose. You remain in control.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={reset}>
            <RotateCcw />
            Reset defaults
          </Button>
          <Button onClick={save}>
            <Save />
            Save changes
          </Button>
        </div>
      </div>
      <div className="notice">
        <AlertTriangle size={16} className="text-warning shrink-0" />
        {dirty
          ? "Unsaved permission changes. Review and save your new rules."
          : "These permissions are frontend simulations and do not enforce real payment restrictions."}
      </div>
      <div className="grid xl:grid-cols-[1.2fr_1fr] gap-6 mt-6">
        <div>
          <section className="panel p-6 mb-6">
            <h2 className="section-title flex items-center gap-2">
              <LockKeyhole size={17} className="text-primary" />
              Transaction limits
            </h2>
            <p className="subtext mt-2 mb-6">Set a ceiling for every payment, day, and month.</p>
            <div className="grid sm:grid-cols-3 gap-4">
              {(
                [
                  { key: "transaction", label: "Per transaction" },
                  { key: "daily", label: "Daily limit" },
                  { key: "monthly", label: "Monthly limit" },
                ] as { key: keyof Limits; label: string }[]
              ).map((l) => (
                <label key={l.key} className="text-xs text-muted-foreground">
                  {l.label}
                  <div className="relative mt-2">
                    <span className="absolute left-3 top-3 text-foreground">₹</span>
                    <input
                      type="number"
                      min="1"
                      aria-label={l.label}
                      value={draft[l.key]}
                      onChange={(e) => {
                        setDraft({ ...draft, [l.key]: Number(e.target.value) });
                        changed();
                      }}
                      className="w-full pl-7"
                    />
                  </div>
                </label>
              ))}
            </div>
          </section>
          <section className="panel p-6">
            <h2 className="section-title">Merchant permissions</h2>
            <p className="subtext mt-2 mb-5">Manage the merchants your agent may propose.</p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                add();
              }}
              className="flex flex-wrap gap-2 mb-5"
            >
              <input
                className="flex-1 min-w-0 text-xs"
                aria-label="Merchant name"
                placeholder="Merchant name"
                value={merchant}
                maxLength={60}
                onChange={(e) => setMerchant(e.target.value)}
              />
              <select
                aria-label="Merchant permission"
                value={kind}
                onChange={(e) => setKind(e.target.value)}
                className="text-xs"
              >
                <option>Approved</option>
                <option>Restricted</option>
              </select>
              <Button type="submit" size="icon" aria-label="Add merchant">
                <Plus />
              </Button>
            </form>
            <div className="eyebrow mb-2">Approved merchants</div>
            {approved.map((m) => (
              <div key={m} className="flex items-center gap-3 py-3 border-b border-border">
                <MerchantIcon merchant={m} />
                <span className="flex-1 text-xs">{m}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setApproved(approved.filter((x) => x !== m));
                    setBlocked([...blocked, m]);
                    changed();
                  }}
                >
                  Revoke
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  title="Remove merchant"
                  aria-label={`Remove ${m}`}
                  onClick={() => {
                    setApproved(approved.filter((x) => x !== m));
                    changed();
                  }}
                >
                  <Trash2 size={14} />
                </Button>
              </div>
            ))}
            <div className="eyebrow mt-6 mb-2">Restricted merchants</div>
            {blocked.map((m) => (
              <div key={m} className="flex items-center gap-3 py-3">
                <span className="icon-box text-destructive">
                  <LockKeyhole size={15} />
                </span>
                <span className="flex-1 text-xs">{m}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setBlocked(blocked.filter((x) => x !== m));
                    setApproved([...approved, m]);
                    changed();
                  }}
                >
                  Allow
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  title="Remove restriction"
                  aria-label={`Remove restriction for ${m}`}
                  onClick={() => {
                    setBlocked(blocked.filter((x) => x !== m));
                    changed();
                  }}
                >
                  <Trash2 size={14} />
                </Button>
              </div>
            ))}
          </section>
        </div>
        <section className="panel p-6 self-start">
          <h2 className="section-title flex items-center gap-2">
            <ShieldCheck size={17} className="text-primary" />
            Category permissions
          </h2>
          <p className="subtext mt-2">Choose which categories are eligible for proposals.</p>
          {categories.map((c) => (
            <div key={c} className="switch-label">
              <div>
                <p className="text-sm font-medium">{c}</p>
                <p className="subtext text-[10px]">
                  {cats.includes(c)
                    ? "Proposals allowed, approval required"
                    : "Proposals blocked in demo checks"}
                </p>
              </div>
              <Switch
                aria-label={`Allow ${c}`}
                checked={cats.includes(c)}
                onCheckedChange={(v) => {
                  setCats(v ? [...cats, c] : cats.filter((x) => x !== c));
                  changed();
                }}
              />
            </div>
          ))}
          <p className="text-xs text-muted-foreground mt-6 flex gap-2">
            <ShieldCheck size={16} className="text-primary shrink-0" />
            Enabling a category never grants independent payment authorisation.
          </p>
        </section>
      </div>
      <section id="auto-approval" className="panel p-6 mt-6 scroll-mt-24">
        <div className="flex flex-wrap justify-between gap-4 items-start">
          <div>
            <h2 className="section-title flex items-center gap-2">
              <Zap size={17} className="text-primary" />
              Auto-Approval Rules
            </h2>
            <p className="subtext mt-2">
              Sample settings. Small, low-risk demo proposals that pass every rule are approved
              without asking you. Everything else comes to you.
            </p>
          </div>
          <Button
            variant={autoRules.paused ? "default" : "destructive"}
            onClick={() => {
              setPaused(!autoRules.paused);
              setAuto({ ...auto, paused: !autoRules.paused });
            }}
          >
            {autoRules.paused ? <Play /> : <Pause />}
            {autoRules.paused ? "Resume auto-approval" : "Emergency pause"}
          </Button>
        </div>
        {autoRules.paused && (
          <div className="notice mt-4">
            <Pause size={16} className="text-destructive shrink-0" />
            Emergency pause is active. Every proposal requires your manual approval.
          </div>
        )}
        <div className="grid lg:grid-cols-2 gap-6 mt-5">
          <div>
            <div className="switch-label">
              <div>
                <p className="text-sm font-medium">Enable auto-approval</p>
                <p className="subtext text-[10px]">Master switch for rule-based approvals</p>
              </div>
              <Switch
                aria-label="Enable auto-approval"
                checked={auto.enabled}
                onCheckedChange={(v) => {
                  setAuto({ ...auto, enabled: v });
                  changed();
                }}
              />
            </div>
            <div className="grid sm:grid-cols-2 gap-4 my-4">
              {(
                [
                  ["maxPerTransaction", "Max per transaction"],
                  ["maxDaily", "Max daily automated spending"],
                ] as const
              ).map(([k, label]) => (
                <label key={k} className="text-xs text-muted-foreground">
                  {label}
                  <div className="relative mt-2">
                    <span className="absolute left-3 top-3 text-foreground">₹</span>
                    <input
                      type="number"
                      min="1"
                      aria-label={label}
                      value={auto[k]}
                      onChange={(e) => {
                        setAuto({ ...auto, [k]: Number(e.target.value) });
                        changed();
                      }}
                      className="w-full pl-7"
                    />
                  </div>
                </label>
              ))}
            </div>
            <p className="subtext text-[10px] mb-2">
              Auto-approved today: {money(autoSpentToday)} · Remaining:{" "}
              {money(Math.max(0, autoRules.maxDaily - autoSpentToday))}
            </p>
            {(
              [
                ["approvedOnly", "Approved merchants only", "Only merchants on your approved list"],
                ["notify", "Notify after every automated transaction", "Show a demo notification"],
              ] as const
            ).map(([k, label, hint]) => (
              <div key={k} className="switch-label">
                <div>
                  <p className="text-sm font-medium">{label}</p>
                  <p className="subtext text-[10px]">{hint}</p>
                </div>
                <Switch
                  aria-label={label}
                  checked={auto[k]}
                  onCheckedChange={(v) => {
                    setAuto({ ...auto, [k]: v });
                    changed();
                  }}
                />
              </div>
            ))}
          </div>
          <div>
            <div className="eyebrow mb-1">Allowed auto-approval categories</div>
            {categories.map((c) => (
              <div key={c} className="switch-label">
                <p className="text-sm">{c}</p>
                <Switch
                  aria-label={`Auto-approve ${c}`}
                  checked={auto.categories.includes(c)}
                  onCheckedChange={(v) => {
                    setAuto({
                      ...auto,
                      categories: v
                        ? [...auto.categories, c]
                        : auto.categories.filter((x) => x !== c),
                    });
                    changed();
                  }}
                />
              </div>
            ))}
          </div>
        </div>
        <div className="eyebrow mt-6 mb-2">Audit log</div>
        {audit.length === 0 ? (
          <p className="subtext">No rule evaluations yet. Ask the AI assistant for a payment.</p>
        ) : (
          audit.slice(0, 8).map((a) => (
            <details key={a.id} className="border-t border-border py-3 text-xs">
              <summary className="flex flex-wrap items-center gap-3 cursor-pointer">
                <span className="font-semibold">{a.merchant}</span>
                <span>{money(a.amount)}</span>
                <Status
                  status={
                    a.outcome === "auto"
                      ? "Approved"
                      : a.outcome === "blocked"
                        ? "Blocked"
                        : "Pending"
                  }
                />
                <span className="text-muted-foreground">
                  {new Date(a.time).toLocaleTimeString("en-IN")} · {a.proposalId}
                </span>
              </summary>
              <p className="mt-2">{a.reason}</p>
              <ul className="mt-2 space-y-1">
                {a.checks.map((c) => (
                  <li key={c.rule} className={c.passed ? "text-primary" : "text-destructive"}>
                    {c.passed ? "✓" : "✕"} {c.rule}
                  </li>
                ))}
              </ul>
            </details>
          ))
        )}
        <p className="text-xs text-muted-foreground mt-4 flex gap-2">
          <ShieldCheck size={16} className="text-primary shrink-0" />
          Only you can change these rules. The AI assistant can never modify or bypass them.
        </p>
      </section>
    </AppShell>
  );
}
