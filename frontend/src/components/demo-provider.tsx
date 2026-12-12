import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import {
  initialProposals,
  initialTransactions,
  defaults,
  categories,
  validateProposal,
  type Proposal,
  type Transaction,
  type Limits,
} from "@/lib/mock-data";
import {
  defaultAutoRules,
  defaultApprovedMerchants,
  evaluateAutoApproval,
  autoSpentOn,
  policySummary,
  type AutoRules,
  type Decision,
  type RuleCheck,
} from "@/lib/auto-approval";
export interface AuditRecord {
  id: string;
  proposalId: string;
  merchant: string;
  amount: number;
  outcome: Decision["outcome"];
  reason: string;
  checks: RuleCheck[];
  time: string;
}
interface DemoState {
  theme: string;
  toggleTheme: () => void;
  proposals: Proposal[];
  transactions: Transaction[];
  addProposal: (p: Proposal) => void;
  decide: (id: string, approved: boolean) => boolean;
  limits: Limits;
  saveLimits: (l: Limits) => void;
  restricted: string[];
  setRestricted: (v: string[]) => void;
  enabled: string[];
  setEnabled: (v: string[]) => void;
  name: string;
  setName: (s: string) => void;
  autoRules: AutoRules;
  setAutoRules: (r: AutoRules) => void;
  setPaused: (v: boolean) => void;
  approvedMerchants: string[];
  setApprovedMerchants: (v: string[]) => void;
  audit: AuditRecord[];
  autoSpentToday: number;
  processProposal: (p: Proposal) => Decision;
}
const DemoContext = createContext<DemoState | null>(null);
export function DemoProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState("dark");
  const [proposals, setProposals] = useState(initialProposals);
  const [transactions, setTransactions] = useState(initialTransactions);
  const [limits, saveLimits] = useState(defaults);
  const [restricted, setRestricted] = useState(["Unknown Store"]);
  const [enabled, setEnabled] = useState(categories);
  const [name, setName] = useState("Abhay Sharma");
  const [autoRules, setAutoRules] = useState(defaultAutoRules);
  const [approvedMerchants, setApprovedMerchants] = useState(defaultApprovedMerchants);
  const [audit, setAudit] = useState<AuditRecord[]>([]);
  const autoSpentToday = autoSpentOn(transactions, new Date());
  const setPaused = (paused: boolean) => {
    setAutoRules((r) => ({ ...r, paused }));
    toast[paused ? "warning" : "success"](
      paused
        ? "Emergency pause on. No demo proposal will be auto-approved."
        : "Auto-approval resumed under your saved rules.",
    );
  };
  const processProposal = (p: Proposal): Decision => {
    const now = new Date();
    const d = evaluateAutoApproval(p, {
      rules: autoRules,
      limits,
      approvedMerchants,
      restricted,
      enabledCategories: enabled,
      autoSpentToday,
      existing: proposals,
      now,
    });
    const status =
      d.outcome === "auto" ? "Approved" : d.outcome === "blocked" ? "Blocked" : "Pending";
    setProposals((prev) => [{ ...p, status }, ...prev.filter((x) => x.id !== p.id)]);
    setAudit((prev) => [
      {
        id: `AUD-${now.getTime()}`,
        proposalId: p.id,
        merchant: p.merchant,
        amount: p.amount,
        outcome: d.outcome,
        reason: d.reason,
        checks: d.checks,
        time: now.toISOString(),
      },
      ...prev,
    ]);
    if (d.outcome !== "manual")
      setTransactions((prev) => [
        {
          id: `TXN-DEMO-${now.getTime()}`,
          merchant: p.merchant,
          category: p.category,
          description: p.description,
          amount: p.amount,
          status: d.outcome === "auto" ? "Successful" : "Blocked",
          date: now.toISOString(),
          method: "Demo wallet",
          approvalType: d.outcome === "auto" ? "Auto" : "Manual",
          ...(d.outcome === "auto" ? { policy: policySummary(autoRules) } : {}),
          checks: d.checks.map(({ rule, passed }) => ({ rule, passed })),
        },
        ...prev,
      ]);
    if (d.outcome === "auto" && autoRules.notify)
      toast.success(`Demo auto-approval: ${p.merchant} ₹${p.amount}. No real money was moved.`);
    return d;
  };
  useEffect(() => {
    const saved = localStorage.getItem("thryvora-theme");
    if (saved === "light" || saved === "dark") setTheme(saved);
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);
  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    localStorage.setItem("thryvora-theme", next);
  };
  const decide = (id: string, approved: boolean) => {
    const p = proposals.find((x) => x.id === id);
    if (!p) return false;
    if (approved) {
      const error = validateProposal(p, limits, restricted, enabled);
      if (error) {
        toast.error(error);
        return false;
      }
    } else if (p.status !== "Pending") return false;
    setProposals((prev) =>
      prev.map((x) => (x.id === id ? { ...x, status: approved ? "Approved" : "Rejected" } : x)),
    );
    setTransactions((prev) => [
      {
        id: `TXN-DEMO-${Date.now()}`,
        merchant: p.merchant,
        category: p.category,
        description: p.description,
        amount: p.amount,
        status: approved ? "Successful" : "Rejected",
        date: new Date().toISOString(),
        method: "Demo wallet",
        approvalType: "Manual",
      },
      ...prev,
    ]);
    toast.success(
      approved ? "Demo payment approved. No real money was moved." : "Payment proposal rejected.",
    );
    return true;
  };
  return (
    <DemoContext.Provider
      value={{
        theme,
        toggleTheme,
        proposals,
        transactions,
        addProposal: (p) => setProposals((prev) => [p, ...prev]),
        decide,
        limits,
        saveLimits,
        restricted,
        setRestricted,
        enabled,
        setEnabled,
        name,
        setName,
        autoRules,
        setAutoRules,
        setPaused,
        approvedMerchants,
        setApprovedMerchants,
        audit,
        autoSpentToday,
        processProposal,
      }}
    >
      {children}
    </DemoContext.Provider>
  );
}
export function useDemo() {
  const value = useContext(DemoContext);
  if (!value) throw new Error("DemoProvider is required");
  return value;
}
