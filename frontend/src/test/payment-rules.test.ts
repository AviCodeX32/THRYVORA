import { describe, it, expect } from "vitest";
import {
  defaults,
  initialProposals,
  simulateProposal,
  validateProposal,
  categories,
  money,
} from "@/lib/mock-data";
const proposal = simulateProposal("Pay ₹430 for my online shopping order.", "TEST-1");
describe("THRYVORA demo payment rules", () => {
  it("creates a pending INR 430 proposal for the shopping example", () => {
    expect(proposal.amount).toBe(430);
    expect(proposal.status).toBe("Pending");
    expect(proposal.category).toBe("Shopping");
  });
  it("never automatically approves the airport cab request", () => {
    expect(simulateProposal("Book a cab to the airport for tomorrow.", "CAB").status).toBe(
      "Pending",
    );
  });
  it("keeps the hotel example under INR 3000", () => {
    expect(simulateProposal("Find me a suitable hotel under ₹3,000.", "HOTEL").amount).toBe(2900);
  });
  it("requires a pending proposal for authorisation", () => {
    expect(validateProposal({ ...proposal, status: "Approved" }, defaults, [], categories)).toBe(
      "Only pending proposals can be approved.",
    );
  });
  it("blocks an amount greater than the transaction permission", () => {
    expect(validateProposal({ ...proposal, amount: 5001 }, defaults, [], categories)).toBe(
      "This proposal exceeds the per-transaction limit.",
    );
  });
  it("blocks restricted merchants independently of approval", () => {
    expect(validateProposal(proposal, defaults, ["Amazon"], categories)).toBe(
      "This merchant is restricted.",
    );
  });
  it("blocks disabled categories independently of approval", () => {
    expect(validateProposal(proposal, defaults, [], ["Travel"])).toBe("This category is disabled.");
  });
  it("checks the remaining daily permission", () => {
    expect(validateProposal(proposal, { ...defaults, daily: 2000 }, [], categories)).toBe(
      "This proposal exceeds the remaining daily limit.",
    );
  });
  it("checks the remaining monthly permission", () => {
    expect(validateProposal(proposal, { ...defaults, monthly: 18500 }, [], categories)).toBe(
      "This proposal exceeds the remaining monthly limit.",
    );
  });
  it("allows a valid pending proposal to reach user confirmation", () => {
    expect(validateProposal(proposal, defaults, [], categories)).toBeNull();
  });
  it("includes each required demonstration status", () => {
    expect(new Set(initialProposals.map((p) => p.status))).toEqual(
      new Set(["Pending", "Approved", "Rejected", "Blocked", "Expired", "Failed"]),
    );
  });
  it("formats wallet amounts as Indian rupees", () => {
    expect(money(24580)).toBe("₹24,580");
  });
});
