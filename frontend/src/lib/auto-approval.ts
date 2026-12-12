// Rule-based auto-approval for the demo. Pure functions only: no requests, no real payments.
import type { Limits, Proposal, Transaction } from "./mock-data";

export interface AutoRules {
  enabled: boolean;
  maxPerTransaction: number;
  maxDaily: number;
  approvedOnly: boolean;
  categories: string[];
  notify: boolean;
  paused: boolean;
}

/** Sample settings for the demo. */
export const defaultAutoRules: AutoRules = {
  enabled: true,
  maxPerTransaction: 1000,
  maxDaily: 2000,
  approvedOnly: true,
  categories: ["Food", "Travel", "Utilities"],
  notify: true,
  paused: false,
};

export const defaultApprovedMerchants = ["Amazon", "Uber", "Zomato", "Netflix", "Airtel"];

export type Outcome = "auto" | "manual" | "blocked";
export interface RuleCheck {
  rule: string;
  passed: boolean;
  detail: string;
  hard: boolean;
}
export interface Decision {
  outcome: Outcome;
  reason: string;
  checks: RuleCheck[];
}
export interface AutoContext {
  rules: AutoRules;
  limits: Limits;
  approvedMerchants: string[];
  restricted: string[];
  enabledCategories: string[];
  autoSpentToday: number;
  existing: Proposal[];
  now: Date;
}

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

export const isDuplicate = (p: Proposal, existing: Proposal[]) =>
  existing.some(
    (x) =>
      x.id !== p.id &&
      (x.status === "Pending" || x.status === "Approved") &&
      same(x.merchant, p.merchant) &&
      x.amount === p.amount &&
      same(x.description, p.description),
  );

export const isExpired = (p: Proposal, now: Date) =>
  p.status === "Expired" ||
  (p.expiresAt ? new Date(p.expiresAt).getTime() <= now.getTime() : false);

export function autoSpentOn(transactions: Transaction[], day: Date) {
  const key = day.toDateString();
  return transactions
    .filter((t) => t.approvalType === "Auto" && t.status === "Successful")
    .filter((t) => new Date(t.date).toDateString() === key)
    .reduce((s, t) => s + t.amount, 0);
}

export function evaluateAutoApproval(p: Proposal, c: AutoContext): Decision {
  const { rules } = c;
  const money = (n: number) => `₹${n.toLocaleString("en-IN")}`;
  const remaining = Math.max(0, rules.maxDaily - c.autoSpentToday);
  const checks: RuleCheck[] = [
    {
      rule: "Valid proposal",
      hard: true,
      passed: p.status === "Pending" && p.amount > 0 && Number.isFinite(p.amount),
      detail: "Proposal must be pending with a positive amount.",
    },
    {
      rule: "Not expired",
      hard: true,
      passed: !isExpired(p, c.now),
      detail: "Proposal must still be within its validity window.",
    },
    {
      rule: "Not a duplicate",
      hard: true,
      passed: !isDuplicate(p, c.existing),
      detail: "An identical proposal is already pending or approved.",
    },
    {
      rule: "Merchant not restricted",
      hard: true,
      passed: !c.restricted.some((m) => same(m, p.merchant)),
      detail: `${p.merchant} is on your restricted list.`,
    },
    {
      rule: "Category enabled",
      hard: true,
      passed: c.enabledCategories.includes(p.category),
      detail: `${p.category} is disabled in your spending permissions.`,
    },
    {
      rule: "Within spending permission",
      hard: true,
      passed: p.amount <= c.limits.transaction,
      detail: `Exceeds your per-transaction permission of ${money(c.limits.transaction)}.`,
    },
    {
      rule: "Auto-approval active",
      hard: false,
      passed: rules.enabled && !rules.paused,
      detail: rules.paused ? "Emergency pause is on." : "Auto-approval is switched off.",
    },
    {
      rule: "Auto-approval amount limit",
      hard: false,
      passed: p.amount <= rules.maxPerTransaction,
      detail: `${money(p.amount)} is above the auto-approval limit of ${money(rules.maxPerTransaction)}.`,
    },
    {
      rule: "Daily auto-approval budget",
      hard: false,
      passed: p.amount <= remaining,
      detail: `Only ${money(remaining)} of the ${money(rules.maxDaily)} daily auto-approval budget remains.`,
    },
    {
      rule: "Approved merchant",
      hard: false,
      passed: !rules.approvedOnly || c.approvedMerchants.some((m) => same(m, p.merchant)),
      detail: `${p.merchant} is not on your approved merchants list.`,
    },
    {
      rule: "Auto-approval category",
      hard: false,
      passed: rules.categories.includes(p.category),
      detail: `${p.category} is not allowed for auto-approval.`,
    },
  ];
  const hardFail = checks.find((x) => x.hard && !x.passed);
  if (hardFail) return { outcome: "blocked", reason: hardFail.detail, checks };
  const softFail = checks.find((x) => !x.passed);
  if (softFail)
    return {
      outcome: "manual",
      reason: `${softFail.detail} Sent for your manual approval.`,
      checks,
    };
  return {
    outcome: "auto",
    reason: `Qualified: ${p.merchant} is approved, ${p.category} is allowed, and ${money(p.amount)} is within the ${money(rules.maxPerTransaction)} limit and remaining daily budget.`,
    checks,
  };
}

export const policySummary = (r: AutoRules) =>
  `Auto-approval rule: up to ${`₹${r.maxPerTransaction.toLocaleString("en-IN")}`} per payment, ${`₹${r.maxDaily.toLocaleString("en-IN")}`} per day${r.approvedOnly ? ", approved merchants only" : ""}`;
