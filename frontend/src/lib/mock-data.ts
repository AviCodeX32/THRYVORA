export const money = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
export type PaymentStatus = "Pending" | "Approved" | "Rejected" | "Blocked" | "Expired" | "Failed";
export interface Proposal {
  id: string;
  merchant: string;
  category: string;
  description: string;
  amount: number;
  status: PaymentStatus;
  created: string;
  expires: string;
  expiresAt?: string;
}
export interface Transaction {
  id: string;
  merchant: string;
  category: string;
  description: string;
  amount: number;
  status: string;
  date: string;
  method: string;
  approvalType?: "Manual" | "Auto";
  policy?: string;
  checks?: { rule: string; passed: boolean }[];
}
export interface Limits {
  transaction: number;
  daily: number;
  monthly: number;
}
export const defaults: Limits = { transaction: 5000, daily: 10000, monthly: 50000 };
export const initialProposals: Proposal[] = [
  {
    id: "PRP-1028",
    merchant: "Uber",
    category: "Travel",
    description: "Airport transfer · Tomorrow, 8:00 AM",
    amount: 850,
    status: "Pending",
    created: "11 Dec 2026, 10:42 AM",
    expires: "In 23 hours",
  },
  {
    id: "PRP-1027",
    merchant: "Amazon",
    category: "Shopping",
    description: "Wireless mouse · Order #AMZ-2841",
    amount: 1499,
    status: "Pending",
    created: "11 Dec 2026, 10:30 AM",
    expires: "In 22 hours",
  },
  {
    id: "PRP-1026",
    merchant: "Zomato",
    category: "Food",
    description: "Lunch order · The Good Bowl",
    amount: 430,
    status: "Pending",
    created: "11 Dec 2026, 10:15 AM",
    expires: "In 45 minutes",
  },
  {
    id: "PRP-1025",
    merchant: "Netflix",
    category: "Entertainment",
    description: "Monthly subscription",
    amount: 649,
    status: "Approved",
    created: "10 Dec 2026, 9:00 AM",
    expires: "Completed",
  },
  {
    id: "PRP-1024",
    merchant: "Unknown Store",
    category: "Shopping",
    description: "Merchant not permitted",
    amount: 2400,
    status: "Blocked",
    created: "10 Dec 2026, 8:20 AM",
    expires: "Blocked by demo permission check",
  },
  {
    id: "PRP-1023",
    merchant: "Swiggy",
    category: "Food",
    description: "Dinner order",
    amount: 520,
    status: "Rejected",
    created: "9 Dec 2026, 7:00 PM",
    expires: "Closed",
  },
  {
    id: "PRP-1022",
    merchant: "MakeMyTrip",
    category: "Travel",
    description: "Hotel booking",
    amount: 2900,
    status: "Expired",
    created: "8 Dec 2026, 11:00 AM",
    expires: "Expired on 9 Dec",
  },
  {
    id: "PRP-1021",
    merchant: "Airtel",
    category: "Utilities",
    description: "Mobile recharge",
    amount: 299,
    status: "Failed",
    created: "8 Dec 2026, 10:00 AM",
    expires: "Demo processing failure",
  },
];
export const initialTransactions: Transaction[] = [
  {
    id: "TXN-8042",
    merchant: "Amazon",
    category: "Shopping",
    description: "Everyday essentials",
    amount: 1299,
    status: "Successful",
    date: "2026-12-11T09:42:00",
    method: "Demo wallet",
  },
  {
    id: "TXN-8041",
    merchant: "Zomato",
    category: "Food",
    description: "Breakfast order",
    amount: 420,
    status: "Successful",
    date: "2026-12-11T08:30:00",
    method: "Demo wallet",
    approvalType: "Auto",
    policy: "Auto-approval rule: up to ₹1,000 per payment, ₹2,000 per day, approved merchants only",
  },
  {
    id: "TXN-8040",
    merchant: "Uber",
    category: "Travel",
    description: "Ride to the office",
    amount: 285,
    status: "Successful",
    date: "2026-12-10T18:15:00",
    method: "Demo wallet",
  },
  {
    id: "TXN-8039",
    merchant: "Netflix",
    category: "Entertainment",
    description: "Standard subscription",
    amount: 649,
    status: "Successful",
    date: "2026-12-10T09:00:00",
    method: "Demo wallet",
  },
  {
    id: "TXN-8038",
    merchant: "Unknown Store",
    category: "Shopping",
    description: "Restricted merchant",
    amount: 2400,
    status: "Blocked",
    date: "2026-12-09T12:00:00",
    method: "Demo wallet",
  },
  {
    id: "TXN-8037",
    merchant: "Airtel",
    category: "Utilities",
    description: "Mobile recharge",
    amount: 299,
    status: "Failed",
    date: "2026-12-08T10:00:00",
    method: "Demo wallet",
  },
  {
    id: "TXN-8036",
    merchant: "Swiggy",
    category: "Food",
    description: "Dinner order",
    amount: 520,
    status: "Rejected",
    date: "2026-12-07T19:00:00",
    method: "Demo wallet",
  },
  {
    id: "TXN-8035",
    merchant: "MakeMyTrip",
    category: "Travel",
    description: "Hotel reservation",
    amount: 2900,
    status: "Pending",
    date: "2026-12-06T11:00:00",
    method: "Demo wallet",
  },
];
export const categories = ["Shopping", "Travel", "Food", "Entertainment", "Utilities", "Other"];
export function validateProposal(
  p: Proposal,
  limits: Limits,
  restricted: string[],
  enabled: string[],
) {
  if (p.status !== "Pending") return "Only pending proposals can be approved.";
  if (p.amount > limits.transaction) return "This proposal exceeds the per-transaction limit.";
  if (p.amount + 1719 > limits.daily) return "This proposal exceeds the remaining daily limit.";
  if (p.amount + 18450 > limits.monthly)
    return "This proposal exceeds the remaining monthly limit.";
  if (p.amount > 24580) return "Insufficient demo balance.";
  if (restricted.some((m) => m.toLowerCase() === p.merchant.toLowerCase()))
    return "This merchant is restricted.";
  if (!enabled.includes(p.category)) return "This category is disabled.";
  return null;
}
export function simulateProposal(text: string, id: string): Proposal {
  const lower = text.toLowerCase();
  const amountMatch =
    text.match(/(?:₹|rs\.?\s*|inr\s*)([\d,]+)/i) ?? text.match(/(?:under|for)\s+([\d,]+)/i);
  const amount = amountMatch?.[1]
    ? Math.max(
        1,
        Number(amountMatch[1].replaceAll(",", "")) -
          (lower.includes("hotel") && lower.includes("under") ? 100 : 0),
      )
    : lower.includes("cab") || lower.includes("airport")
      ? 850
      : lower.includes("hotel")
        ? 2900
        : 430;
  const travel = /cab|airport|hotel|ride/.test(lower);
  const food = /food|lunch|dinner|zomato/.test(lower);
  return {
    id,
    merchant: lower.includes("hotel") ? "MakeMyTrip" : travel ? "Uber" : food ? "Zomato" : "Amazon",
    category: travel ? "Travel" : food ? "Food" : "Shopping",
    description: text,
    amount,
    status: "Pending",
    created: "11 Dec 2026, just now",
    expires: "In 24 hours",
    expiresAt: new Date(Date.now() + 86_400_000).toISOString(),
  };
}
