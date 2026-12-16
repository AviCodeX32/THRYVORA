import type { Proposal, Transaction, Limits } from "./mock-data";

export interface PaymentService {
  listProposals(): Promise<Proposal[]>;
  listTransactions(): Promise<Transaction[]>;
  savePermissions(limits: Limits): Promise<void>;
}

export const API_BASE_URL =
  (import.meta.env["VITE_API_BASE_URL"] as string | undefined)?.trim() ||
  "http://localhost:5000";

export interface HealthResponse {
  status: string;
  service: string;
  persistence: "mongodb" | "in-memory";
  dbError?: string | null;
  chainId: number;
}

export interface WalletOverview {
  address: string;
  chainId: number;
  network: string;
  ethBalance: string;
  usdcBalance: string;
  baseScanAddressUrl: string;
}

export type AgentStepType =
  | "PLANNING"
  | "RAG_RETRIEVAL"
  | "FREE_TOOL"
  | "HTTP_402_QUOTE"
  | "FIREWALL_APPROVED"
  | "FIREWALL_BLOCKED"
  | "ESCALATION_REQUIRED"
  | "USDC_PAID"
  | "REPORT_ANCHORED";

export interface AgentStep {
  stepNumber: number;
  type: AgentStepType;
  title: string;
  detail: string;
  amountUsdc: number | null;
  txHash: string | null;
  baseScanUrl: string | null;
  timestamp: string;
}

export interface PendingApproval {
  toolName: string;
  amountUsdc: number;
  recipient: string;
  reason: string;
  args?: Record<string, unknown>;
}

export interface AgentSession {
  sessionId: string;
  status: "RUNNING" | "COMPLETED" | "AWAITING_APPROVAL" | "FAILED";
  prompt: string;
  maxBudgetUsdc: number;
  autoApproveLimitUsdc: number;
  spentUsdc: number;
  simulateAttack: boolean;
  pendingApproval: PendingApproval | null;
  steps: AgentStep[];
  paymentTxHashes: string[];
  finalReport: string;
  reportHash: string | null;
  anchorTxHash: string | null;
  anchorBaseScanUrl: string | null;
  error: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface RunAgentPayload {
  prompt: string;
  maxBudgetUsdc: number;
  autoApproveLimitUsdc: number;
  simulateAttack: boolean;
}

export interface VerifyReportResponse {
  isValid: boolean;
  computedHash: string;
  onchainHash: string;
  anchorTxHash: string | null;
  anchorBaseScanUrl: string | null;
  message: string;
}

export interface AuthUser {
  userId: string;
  name: string;
  email: string;
  isDemo: boolean;
  limits?: Limits & {
    maxBudgetUsdc?: number;
    autoApproveLimitUsdc?: number;
  };
  createdAt?: string;
  updatedAt?: string;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

const TOKEN_KEY = "thryvora_auth_token";
const LOGGED_OUT_KEY = "thryvora_logged_out";

export const authStorage = {
  getToken: () =>
    typeof window !== "undefined" ? window.localStorage.getItem(TOKEN_KEY) : null,
  setToken: (token: string) => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(TOKEN_KEY, token);
      window.localStorage.removeItem(LOGGED_OUT_KEY);
    }
  },
  markLoggedOut: () => {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(TOKEN_KEY);
      window.localStorage.setItem(LOGGED_OUT_KEY, "true");
    }
  },
  isLoggedOut: () =>
    typeof window !== "undefined" &&
    window.localStorage.getItem(LOGGED_OUT_KEY) === "true",
};

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const token = authStorage.getToken();
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers || {}),
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      (data as { error?: string }).error || `Request failed (${res.status})`,
    );
  }
  return data as T;
}

export const authApi = {
  register: (payload: { name: string; email: string; password: string }) =>
    requestJson<AuthResponse>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  login: (payload: { email: string; password: string }) =>
    requestJson<AuthResponse>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  demoLogin: () =>
    requestJson<AuthResponse>("/api/auth/demo", {
      method: "POST",
    }),
  me: () => requestJson<{ user: AuthUser }>("/api/auth/me"),
  updateProfile: (payload: { name?: string; email?: string }) =>
    requestJson<{ user: AuthUser }>("/api/auth/profile", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  updatePermissions: (limits: Limits) =>
    requestJson<{ user: AuthUser }>("/api/auth/permissions", {
      method: "PUT",
      body: JSON.stringify({ limits }),
    }),
};

export const guardPayApi = {
  getHealth: () => requestJson<HealthResponse>("/health"),
  getWallet: () => requestJson<WalletOverview>("/api/wallet"),
  runAgent: (payload: RunAgentPayload) =>
    requestJson<AgentSession>("/api/agent/run", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  approveAgent: (sessionId: string, approved: boolean) =>
    requestJson<AgentSession>("/api/agent/approve", {
      method: "POST",
      body: JSON.stringify({ sessionId, approved }),
    }),
  listSessions: () =>
    requestJson<{ sessions: AgentSession[] }>("/api/agent/sessions"),
  getSession: (sessionId: string) =>
    requestJson<AgentSession>(`/api/agent/sessions/${sessionId}`),
  verifyReport: (sessionId: string, reportText: string) =>
    requestJson<VerifyReportResponse>(`/api/reports/${sessionId}/verify`, {
      method: "POST",
      body: JSON.stringify({ reportText }),
    }),
};

export interface ChatThreadRecord {
  threadId: string;
  userId: string;
  title: string;
  messages: unknown[];
  createdAt: string;
  updatedAt: string;
}

export interface WorkspaceStateRecord {
  userId?: string;
  proposals?: Proposal[];
  transactions?: Transaction[];
  limits?: Limits;
  autoRules?: Record<string, unknown>;
  approvedMerchants?: string[];
  restricted?: string[];
  enabled?: string[];
  audit?: unknown[];
  preferences?: Record<string, boolean>;
}

export const chatApi = {
  listThreads: () =>
    requestJson<{ threads: ChatThreadRecord[] }>("/api/chat/threads"),
  saveThread: (payload: {
    threadId?: string;
    title: string;
    messages: unknown[];
  }) =>
    requestJson<{ thread: ChatThreadRecord }>("/api/chat/threads", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  deleteThread: (threadId: string) =>
    requestJson<{ deleted: boolean }>(`/api/chat/threads/${threadId}`, {
      method: "DELETE",
    }),
};

export const workspaceApi = {
  get: () =>
    requestJson<{ workspace: WorkspaceStateRecord | null }>("/api/workspace"),
  save: (payload: WorkspaceStateRecord) =>
    requestJson<{ workspace: WorkspaceStateRecord }>("/api/workspace", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
};
