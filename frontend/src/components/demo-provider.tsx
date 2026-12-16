import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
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
import { authApi, authStorage, workspaceApi, type AuthUser } from "@/lib/api-service";
const defaultPreferences: Record<string, boolean> = {
  "Payment proposals": true,
  "Transaction updates": true,
  "Budget alerts": true,
  "Weekly summary": false,
  "Require approval for every payment": true,
  "Show permission warnings": true,
};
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
  user: AuthUser | null;
  authLoading: boolean;
  loginWithEmail: (email: string, password: string) => Promise<AuthUser>;
  registerWithEmail: (name: string, email: string, password: string) => Promise<AuthUser>;
  loginAsDemo: () => Promise<AuthUser>;
  logout: () => void;
  updateUserProfile: (payload: { name: string; email: string }) => Promise<AuthUser>;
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
  preferences: Record<string, boolean>;
  setPreferences: (p: Record<string, boolean>) => void;
}
const DemoContext = createContext<DemoState | null>(null);
export function DemoProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState("dark");
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [proposals, setProposals] = useState(initialProposals);
  const [transactions, setTransactions] = useState(initialTransactions);
  const [limits, setLimits] = useState(defaults);
  const [restricted, setRestricted] = useState(["Unknown Store"]);
  const [enabled, setEnabled] = useState(categories);
  const [name, setName] = useState("Demo Reviewer");
  const [autoRules, setAutoRules] = useState(defaultAutoRules);
  const [approvedMerchants, setApprovedMerchants] = useState(defaultApprovedMerchants);
  const [audit, setAudit] = useState<AuditRecord[]>([]);
  const [preferences, setPreferences] = useState<Record<string, boolean>>(defaultPreferences);
  const hydratedUserIdRef = useRef<string | null>(null);
  const autoSpentToday = autoSpentOn(transactions, new Date());

  const hydrateWorkspaceForUser = async (targetUser: AuthUser) => {
    const emptyAutoRules: AutoRules = { ...defaultAutoRules };
    const cleanState = {
      proposals: targetUser.isDemo ? initialProposals : [],
      transactions: targetUser.isDemo ? initialTransactions : [],
      limits: defaults,
      autoRules: targetUser.isDemo ? defaultAutoRules : emptyAutoRules,
      approvedMerchants: targetUser.isDemo ? defaultApprovedMerchants : [],
      restricted: targetUser.isDemo ? ["Unknown Store"] : [],
      enabled: categories,
      audit: [] as AuditRecord[],
      preferences: defaultPreferences,
    };

    // Reset immediately so previous user's state never bleeds into a new account
    setProposals(cleanState.proposals);
    setTransactions(cleanState.transactions);
    setLimits(cleanState.limits);
    setAutoRules(cleanState.autoRules);
    setApprovedMerchants(cleanState.approvedMerchants);
    setRestricted(cleanState.restricted);
    setEnabled(cleanState.enabled);
    setAudit(cleanState.audit);
    setPreferences(cleanState.preferences);

    try {
      const { workspace } = await workspaceApi.get();
      if (workspace) {
        if (Array.isArray(workspace.proposals)) setProposals(workspace.proposals);
        if (Array.isArray(workspace.transactions)) setTransactions(workspace.transactions);
        if (workspace.limits) setLimits(workspace.limits);
        if (workspace.autoRules) setAutoRules(workspace.autoRules as unknown as AutoRules);
        if (Array.isArray(workspace.approvedMerchants))
          setApprovedMerchants(workspace.approvedMerchants);
        if (Array.isArray(workspace.restricted)) setRestricted(workspace.restricted);
        if (Array.isArray(workspace.enabled)) setEnabled(workspace.enabled);
        if (Array.isArray(workspace.audit)) setAudit(workspace.audit as AuditRecord[]);
        if (workspace.preferences) setPreferences(workspace.preferences);
      } else {
        await workspaceApi.save({
          proposals: cleanState.proposals,
          transactions: cleanState.transactions,
          limits: cleanState.limits,
          autoRules: cleanState.autoRules as unknown as Record<string, unknown>,
          approvedMerchants: cleanState.approvedMerchants,
          restricted: cleanState.restricted,
          enabled: cleanState.enabled,
          audit: cleanState.audit,
          preferences: cleanState.preferences,
        });
      }
      hydratedUserIdRef.current = targetUser.userId;
    } catch {
      hydratedUserIdRef.current = targetUser.userId;
    }
  };

  const applyAuthenticatedUser = (nextUser: AuthUser) => {
    setUser(nextUser);
    setName(nextUser.name);
    if (
      nextUser.limits &&
      typeof nextUser.limits.transaction === "number" &&
      typeof nextUser.limits.daily === "number" &&
      typeof nextUser.limits.monthly === "number"
    ) {
      setLimits({
        transaction: nextUser.limits.transaction,
        daily: nextUser.limits.daily,
        monthly: nextUser.limits.monthly,
      });
    }
    void hydrateWorkspaceForUser(nextUser);
  };

  useEffect(() => {
    let active = true;
    const bootstrapAuth = async () => {
      try {
        const token = authStorage.getToken();
        if (token) {
          const res = await authApi.me();
          if (active) applyAuthenticatedUser(res.user);
          return;
        }
        if (!authStorage.isLoggedOut()) {
          const demoRes = await authApi.demoLogin();
          authStorage.setToken(demoRes.token);
          if (active) applyAuthenticatedUser(demoRes.user);
        }
      } catch {
        if (!authStorage.isLoggedOut()) {
          try {
            const demoRes = await authApi.demoLogin();
            authStorage.setToken(demoRes.token);
            if (active) applyAuthenticatedUser(demoRes.user);
          } catch {
            // Backend offline; keep local state usable
          }
        }
      } finally {
        if (active) setAuthLoading(false);
      }
    };
    void bootstrapAuth();
    return () => {
      active = false;
    };
  }, []);

  const loginWithEmail = async (email: string, password: string) => {
    const res = await authApi.login({ email, password });
    authStorage.setToken(res.token);
    applyAuthenticatedUser(res.user);
    return res.user;
  };

  const registerWithEmail = async (fullName: string, email: string, password: string) => {
    const res = await authApi.register({ name: fullName, email, password });
    authStorage.setToken(res.token);
    applyAuthenticatedUser(res.user);
    return res.user;
  };

  const loginAsDemo = async () => {
    const res = await authApi.demoLogin();
    authStorage.setToken(res.token);
    applyAuthenticatedUser(res.user);
    return res.user;
  };

  const logout = () => {
    authStorage.markLoggedOut();
    hydratedUserIdRef.current = null;
    setUser(null);
    setProposals([]);
    setTransactions([]);
    setAudit([]);
    setApprovedMerchants([]);
    setRestricted([]);
    setLimits(defaults);
    setAutoRules(defaultAutoRules);
    setPreferences(defaultPreferences);
  };

  useEffect(() => {
    if (!user?.userId || hydratedUserIdRef.current !== user.userId) return;
    if (!authStorage.getToken()) return;
    void workspaceApi
      .save({
        proposals,
        transactions,
        limits,
        autoRules: autoRules as unknown as Record<string, unknown>,
        approvedMerchants,
        restricted,
        enabled,
        audit,
        preferences,
      })
      .catch(() => {});
  }, [
    user?.userId,
    proposals,
    transactions,
    limits,
    autoRules,
    approvedMerchants,
    restricted,
    enabled,
    audit,
    preferences,
  ]);

  const updateUserProfile = async (payload: { name: string; email: string }) => {
    const res = await authApi.updateProfile(payload);
    applyAuthenticatedUser(res.user);
    return res.user;
  };

  const saveLimits = (nextLimits: Limits) => {
    setLimits(nextLimits);
    if (authStorage.getToken()) {
      void authApi.updatePermissions(nextLimits).catch(() => {});
    }
  };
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
        user,
        authLoading,
        loginWithEmail,
        registerWithEmail,
        loginAsDemo,
        logout,
        updateUserProfile,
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
        preferences,
        setPreferences,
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
