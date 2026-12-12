import { describe, it, expect } from "vitest";
import { defaults, categories, type Proposal } from "@/lib/mock-data";
import { evaluateAutoApproval, defaultAutoRules, type AutoContext } from "@/lib/auto-approval";
const now = new Date("2026-12-12T10:00:00");
const p: Proposal = {
  id: "A1",
  merchant: "Zomato",
  category: "Food",
  description: "Lunch",
  amount: 430,
  status: "Pending",
  created: "",
  expires: "",
  expiresAt: "2026-12-13T10:00:00",
};
const ctx: AutoContext = {
  rules: defaultAutoRules,
  limits: defaults,
  approvedMerchants: ["Zomato"],
  restricted: ["Unknown Store"],
  enabledCategories: categories,
  autoSpentToday: 0,
  existing: [],
  now,
};
describe("auto-approval rules", () => {
  it("auto-approves a qualifying proposal", () =>
    expect(evaluateAutoApproval(p, ctx).outcome).toBe("auto"));
  it("sends amounts above ₹1,000 to manual approval", () =>
    expect(evaluateAutoApproval({ ...p, amount: 1200 }, ctx).outcome).toBe("manual"));
  it("sends proposals beyond the ₹2,000 daily budget to manual", () =>
    expect(evaluateAutoApproval(p, { ...ctx, autoSpentToday: 1800 }).outcome).toBe("manual"));
  it("sends unapproved merchants to manual", () =>
    expect(evaluateAutoApproval({ ...p, merchant: "Swiggy" }, ctx).outcome).toBe("manual"));
  it("blocks restricted merchants", () =>
    expect(evaluateAutoApproval({ ...p, merchant: "Unknown Store" }, ctx).outcome).toBe("blocked"));
  it("blocks expired proposals", () =>
    expect(evaluateAutoApproval({ ...p, expiresAt: "2026-12-11T10:00:00" }, ctx).outcome).toBe(
      "blocked",
    ));
  it("blocks duplicates", () =>
    expect(
      evaluateAutoApproval(p, { ...ctx, existing: [{ ...p, id: "A0", status: "Approved" }] })
        .outcome,
    ).toBe("blocked"));
  it("never auto-approves while paused", () =>
    expect(
      evaluateAutoApproval(p, { ...ctx, rules: { ...defaultAutoRules, paused: true } }).outcome,
    ).toBe("manual"));
});
