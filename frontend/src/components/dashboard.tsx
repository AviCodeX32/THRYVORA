import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  Wallet,
  ArrowUpRight,
  ArrowDownLeft,
  ShieldCheck,
  Sparkles,
  ChevronRight,
  CalendarDays,
  CircleCheck,
  Clock3,
  SlidersHorizontal,
  ArrowLeftRight,
  TrendingUp,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { AppShell } from "./app-shell";
import { useDemo } from "./demo-provider";
import { money, type Proposal } from "@/lib/mock-data";
import { MerchantIcon, ReviewDialog, TransactionTable } from "./payment-ui";
const series = {
  Daily: [120, 90, 130, 190, 160, 270, 210, 320, 260, 400, 330, 490],
  Weekly: [900, 600, 1000, 800, 1600, 1100, 1800, 1300, 2200, 1700, 2900, 2300],
  Monthly: [1200, 1000, 1600, 1300, 2300, 1800, 3000, 2500, 3400, 2900, 4200, 3600],
};
function SpendingChart({ period }: { period: keyof typeof series }) {
  const values = series[period];
  const points = values
    .map(
      (v, i) =>
        `${54 + i * 49},${194 - (v / (period === "Daily" ? 600 : period === "Weekly" ? 3600 : 5000)) * 155}`,
    )
    .join(" ");
  const max = period === "Daily" ? 600 : period === "Weekly" ? 3600 : 5000;
  return (
    <svg
      viewBox="0 0 630 245"
      role="img"
      aria-label={`${period} demo spending chart`}
      className="w-full h-auto"
    >
      <title>{`${period} spending in INR`}</title>
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i}>
          <line x1="54" x2="615" y1={35 + i * 40} y2={35 + i * 40} className="chart-grid" />
          <text x="0" y={39 + i * 40} className="chart-text">
            {i === 4 ? "₹0" : money(Math.round((max * (4 - i)) / 4))}
          </text>
        </g>
      ))}
      <polygon points={`54,195 ${points} 593,195`} className="chart-area" />
      <polyline points={points} className="chart-line" />
      <circle cx="544" cy={194 - ((values[10] ?? 0) / max) * 155} r="5" className="chart-point" />
      {(period === "Daily"
        ? ["8 AM", "10 AM", "12 PM", "2 PM", "4 PM", "6 PM"]
        : period === "Weekly"
          ? ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
          : ["1 Dec", "5 Dec", "10 Dec", "15 Dec", "20 Dec", "25 Dec"]
      ).map((s, i) => (
        <text
          key={s}
          x={54 + i * 106}
          y="231"
          textAnchor={i === 0 ? "start" : "middle"}
          className="chart-text"
        >
          {s}
        </text>
      ))}
    </svg>
  );
}
export function Dashboard() {
  const { name, proposals, transactions, limits, autoRules, autoSpentToday } = useDemo();
  const autoCount = transactions.filter((t) => t.approvalType === "Auto").length;
  const [period, setPeriod] = useState<keyof typeof series>("Weekly");
  const [review, setReview] = useState<Proposal | null>(null);
  const pending = proposals.filter((p) => p.status === "Pending");
  return (
    <AppShell>
      <div className="flex flex-wrap justify-between gap-4 items-start mb-7">
        <div>
          <div className="eyebrow mb-2.5">Your financial command centre</div>
          <h1 className="text-2xl sm:text-[28px] font-semibold">
            Good evening, {name.split(" ")[0]} <span className="text-primary">.</span>
          </h1>
          <p className="text-muted-foreground text-xs sm:text-sm mt-2">
            A clear view of your money. Complete control over every payment.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground pt-4">
          <CalendarDays size={15} /> Friday, 11 December 2026
        </div>
      </div>
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <div className="panel stat-card border-primary/35">
          <div className="flex justify-between items-center">
            <span className="text-xs text-muted-foreground">Available balance</span>
            <span className="icon-box teal h-8 w-8">
              <Wallet size={16} />
            </span>
          </div>
          <p className="stat-value">
            ₹24,580<span className="text-base text-muted-foreground">.00</span>
          </p>
          <div className="flex items-center gap-1.5 text-[10px] text-primary">
            <CircleCheck size={12} /> Wallet active{" "}
            <span className="text-muted-foreground ml-auto">INR</span>
          </div>
        </div>
        <div className="panel stat-card">
          <div className="flex justify-between items-center">
            <span className="text-xs text-muted-foreground">Spent today</span>
            <span className="icon-box blue h-8 w-8">
              <ArrowUpRight size={16} />
            </span>
          </div>
          <p className="stat-value">
            ₹1,719<span className="text-base text-muted-foreground">.00</span>
          </p>
          <p className="text-[10px] text-muted-foreground flex items-center gap-1.5">
            <TrendingUp className="text-primary" size={12} />
            <span>
              <span className="text-primary">12.8% less</span> than yesterday
            </span>
          </p>
        </div>
        <div className="panel stat-card">
          <div className="flex justify-between items-center">
            <span className="text-xs text-muted-foreground">Spent this month</span>
            <span className="icon-box h-8 w-8">
              <ArrowDownLeft size={16} />
            </span>
          </div>
          <p className="stat-value">
            ₹18,450<span className="text-base text-muted-foreground">.00</span>
          </p>
          <p className="text-[10px] text-muted-foreground">
            {((18450 / limits.monthly) * 100).toFixed(1)}% of your monthly budget
          </p>
        </div>
        <div className="panel stat-card">
          <div className="flex justify-between items-center">
            <span className="text-xs text-muted-foreground">Pending approvals</span>
            <span className="icon-box amber h-8 w-8">
              <Clock3 size={16} />
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <p className="stat-value">{pending.length.toString().padStart(2, "0")}</p>
            <span className="subtext">payments</span>
          </div>
          <Link to="/approvals" className="text-[10px] text-warning flex items-center gap-1">
            Awaiting your authorisation <ArrowUpRight size={12} />
          </Link>
        </div>
      </div>
      <section className="panel p-5 mb-6 flex flex-wrap items-center gap-6">
        <div className="flex items-center gap-3 min-w-48">
          <span className="icon-box teal h-9 w-9">
            <Zap size={17} />
          </span>
          <div>
            <h2 className="section-title">Auto-Approval</h2>
            <p
              className={`text-xs font-semibold ${autoRules.paused ? "text-destructive" : autoRules.enabled ? "text-primary" : "text-muted-foreground"}`}
            >
              {autoRules.paused ? "Paused" : autoRules.enabled ? "Active" : "Off"} · demo rules
            </p>
          </div>
        </div>
        {[
          ["Auto-approved transactions", String(autoCount)],
          ["Auto-approved today", money(autoSpentToday)],
          ["Remaining daily budget", money(Math.max(0, autoRules.maxDaily - autoSpentToday))],
        ].map(([k, v]) => (
          <div key={k}>
            <p className="subtext text-[10px]">{k}</p>
            <p className="text-lg font-semibold">{v}</p>
          </div>
        ))}
        <Button asChild variant="outline" size="sm" className="ml-auto">
          <Link to="/permissions" hash="auto-approval">
            Auto-Approval Rules <ArrowUpRight />
          </Link>
        </Button>
      </section>
      <div className="grid xl:grid-cols-[1fr_310px] 2xl:grid-cols-[1fr_350px] gap-5 mb-6">
        <section className="panel p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="section-title">Spending overview</h2>
              <p className="subtext mt-1">A little insight goes a long way.</p>
            </div>
            <div className="flex bg-background p-1 rounded-md border border-border">
              {(["Daily", "Weekly", "Monthly"] as const).map((p) => (
                <Button
                  key={p}
                  variant={period === p ? "secondary" : "ghost"}
                  size="sm"
                  className={`text-[10px] px-3 h-7 ${period === p ? "text-primary" : "text-muted-foreground"}`}
                  onClick={() => setPeriod(p)}
                >
                  {p}
                </Button>
              ))}
            </div>
          </div>
          <div className="flex gap-4 items-baseline mt-5 mb-3">
            <span className="text-[25px] font-semibold">
              {money(period === "Weekly" ? 6840 : period === "Daily" ? 1719 : 18450)}
            </span>
            <span className="text-[10px] text-primary flex gap-1 items-center">
              <TrendingUp size={12} /> 8.2% less{" "}
              <span className="text-muted-foreground hidden sm:inline">
                vs. last {period === "Weekly" ? "week" : period === "Daily" ? "day" : "month"}
              </span>
            </span>
          </div>
          <SpendingChart period={period} />
          <div className="flex gap-2 items-center justify-center subtext text-[10px]">
            <span className="w-2 h-2 bg-primary rounded-full" />
            Total spending <span className="text-muted-foreground ml-4">All amounts in INR</span>
          </div>
        </section>
        <section className="panel p-6">
          <div className="flex justify-between items-center">
            <h2 className="section-title">Spending limits</h2>
            <SlidersHorizontal size={16} className="text-muted-foreground" />
          </div>
          <p className="subtext mt-1 mb-6">Your rules. Always respected.</p>
          {[
            { name: "Daily limit", spent: 1719, max: limits.daily },
            { name: "Monthly limit", spent: 18450, max: limits.monthly },
          ].map((l) => (
            <div key={l.name} className="mb-6">
              <div className="flex justify-between text-xs mb-2.5">
                <span className="text-muted-foreground">{l.name}</span>
                <span>
                  {money(l.spent)} <span className="text-muted-foreground">/ {money(l.max)}</span>
                </span>
              </div>
              <div className="progress-track">
                <span style={{ width: `${Math.min(100, (l.spent / l.max) * 100)}%` }} />
              </div>
              <p className="text-[10px] text-muted-foreground mt-2">
                {money(Math.max(0, l.max - l.spent))} remaining
              </p>
            </div>
          ))}
          <div className="flex justify-between text-xs border-t border-border pt-4 mb-5">
            <span className="text-muted-foreground">Per-transaction limit</span>
            <span>{money(limits.transaction)}</span>
          </div>
          <Button asChild variant="outline" className="w-full text-xs bg-transparent">
            <Link to="/permissions">
              Manage permissions <ArrowUpRight size={14} />
            </Link>
          </Button>
        </section>
      </div>
      <section className="assistant-banner py-5 px-6 flex flex-wrap justify-between items-center gap-5 mb-6">
        <div className="flex items-center gap-4">
          <span className="icon-box teal h-11 w-11">
            <Sparkles size={21} />
          </span>
          <div>
            <h2 className="section-title">Your next payment starts with an intent.</h2>
            <p className="subtext mt-1">
              Let your AI assistant do the planning. You make the final call.
            </p>
          </div>
        </div>
        <Button asChild className="text-xs">
          <Link to="/assistant">
            <Sparkles size={15} /> Ask AI Assistant <ArrowUpRight size={14} />
          </Link>
        </Button>
      </section>
      <div className="grid xl:grid-cols-[.85fr_1.35fr] gap-5 mb-6">
        <section className="panel">
          <div className="p-5 flex justify-between items-center border-b border-border">
            <div className="flex items-center gap-2">
              <h2 className="section-title">Needs your approval</h2>
              <span className="status pending px-1.5">{pending.length}</span>
            </div>
            <Link to="/approvals" className="text-primary text-[10px] flex items-center gap-1">
              View all <ChevronRight size={13} />
            </Link>
          </div>
          <div className="px-5">
            {pending.slice(0, 3).map((p, i) => (
              <div
                key={p.id}
                className={`flex items-center gap-3 py-[17px] ${i ? "border-t border-border" : ""}`}
              >
                <MerchantIcon merchant={p.merchant} />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold">{p.merchant}</p>
                  <p className="subtext text-[10px] truncate">{p.description}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-semibold mb-1">{money(p.amount)}</p>
                  <Button
                    variant="link"
                    size="sm"
                    className="p-0 h-auto text-[10px]"
                    onClick={() => setReview(p)}
                  >
                    Review <ArrowUpRight size={11} />
                  </Button>
                </div>
              </div>
            ))}
            {pending.length === 0 && (
              <p className="subtext py-12 text-center">You're all caught up.</p>
            )}
          </div>
          <div className="text-[10px] text-muted-foreground flex items-center gap-2 border-t border-border px-5 py-3">
            <ShieldCheck size={13} className="text-primary" /> Nothing moves without your approval.
          </div>
        </section>
        <section className="panel overflow-hidden">
          <div className="p-5 flex justify-between items-center">
            <h2 className="section-title">Recent transactions</h2>
            <Link to="/transactions" className="text-primary text-[10px] flex items-center gap-1">
              View all <ChevronRight size={13} />
            </Link>
          </div>
          <TransactionTable transactions={transactions.slice(0, 3)} compact />
        </section>
      </div>
      <section className="panel p-5 sm:p-6 mb-6">
        <div className="flex flex-wrap items-center gap-8">
          <div className="sm:w-40">
            <h2 className="section-title">Spending by category</h2>
            <p className="subtext mt-2">This month, in perspective.</p>
          </div>
          <div
            className="donut shrink-0"
            role="img"
            aria-label="Shopping 42%, Travel 28%, Food 18%, Other 12%"
          />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-8 gap-y-4 flex-1">
            {[
              { name: "Shopping", amount: 7749, percent: 42, color: "text-primary" },
              { name: "Travel", amount: 5166, percent: 28, color: "text-info" },
              { name: "Food", amount: 3321, percent: 18, color: "text-warning" },
              { name: "Other", amount: 2214, percent: 12, color: "text-muted-foreground" },
            ].map((c) => (
              <div key={c.name}>
                <p className="text-xs text-muted-foreground flex gap-2 items-center">
                  <span className={`w-1.5 h-1.5 rounded-full bg-current ${c.color}`} />
                  {c.name}
                  <span className="ml-auto text-[10px]">{c.percent}%</span>
                </p>
                <p className="text-base font-semibold mt-2">{money(c.amount)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <div className="flex flex-wrap justify-between items-center gap-4 border-t border-border py-4">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <ShieldCheck size={15} className="text-primary" />
          <span>
            AI proposes. <span className="text-foreground">You authorise.</span>
          </span>
        </div>
        <div className="flex flex-wrap gap-5">
          <Link
            to="/approvals"
            className="flex items-center gap-1.5 text-[10px] text-muted-foreground"
          >
            <ShieldCheck size={13} /> Approvals <ArrowUpRight size={11} />
          </Link>
          <Link
            to="/permissions"
            className="flex items-center gap-1.5 text-[10px] text-muted-foreground"
          >
            <SlidersHorizontal size={13} /> Permissions <ArrowUpRight size={11} />
          </Link>
          <Link
            to="/transactions"
            className="flex items-center gap-1.5 text-[10px] text-muted-foreground"
          >
            <ArrowLeftRight size={13} /> Transactions <ArrowUpRight size={11} />
          </Link>
        </div>
      </div>
      <ReviewDialog proposal={review} onClose={() => setReview(null)} />
    </AppShell>
  );
}
