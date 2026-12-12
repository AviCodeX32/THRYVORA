# THRYVORA × GuardPay AI

**Delegate. Approve. Pay.** — An autonomous AI research and payment governance platform pairing a deterministic **Policy Firewall**, **HTTP 402 (`x402`)** USDC settlement, **Base Sepolia** onchain report anchoring (`ReportRegistry.sol`), and a full-stack **React + TypeScript + Express + MongoDB** dashboard.

---

## Project Structure

```text
THRYVORA/
├── README.md
├── frontend/                 # React 19 + TypeScript + Vite + TanStack Start + Tailwind CSS
│   └── src/
│       ├── components/       # Dashboard, AI Assistant, Approvals, Permissions, Transactions, Security & Web3, Settings, Auth
│       ├── lib/              # Typed GuardPay API client, auth storage, auto-approval rules
│       └── routes/           # TanStack file-based routes
└── server/                   # Node.js + Express (ES Modules) + Gemini + viem + Mongoose
    └── src/
        ├── config/           # MongoDB (with in-memory Map fallback) & Base Sepolia viem clients
        ├── middleware/       # HTTP 402 x402Paywall verification middleware
        ├── models/           # User, Session, ChatThread, WorkspaceState
        ├── routes/           # /api/auth, /api/chat, /api/workspace, /api/agent, /api/data, /api/reports
        └── services/         # Gemini agentOrchestrator, policyFirewall, authService, web3Service
```

---

## Key Features

### 1. Deterministic Policy Firewall (`server/src/services/policyFirewall.js`)
Every payment request initiated by the AI agent passes through strict code-enforced checks before any `viem` transaction is signed:
- **Recipient Allowlist Check:** Blocks unauthorized or prompt-injected recipient addresses (`PROVIDER_WALLET_ADDRESS` allowlist).
- **Per-Task USDC Budget Cap:** Blocks transactions exceeding `maxBudgetUsdc`.
- **GoPlus Risk Shield:** Queries GoPlus Address Security API (`chain_id=84532`) with a 2.5s timeout.
- **Human-in-the-Loop Escalation:** Pauses execution (`AWAITING_APPROVAL`) whenever an amount exceeds `autoApproveLimitUsdc`, awaiting explicit user approval/rejection.

### 2. HTTP 402 (`x402`) Paid Data Marketplace (`server/src/middleware/x402Paywall.js`)
- `GET /api/data/basic-token?query=...` — Free (`$0.00`)
- `GET /api/data/pro-sentiment?query=...` — HTTP 402 (`$0.05 USDC`), supports `simulateAttack=true` prompt-injection demo
- `GET /api/data/deep-audit?query=...` — HTTP 402 (`$0.15 USDC`)
- `GET /api/data/institutional-report?query=...` — HTTP 402 (`$0.35 USDC`)

### 3. Onchain SHA-256 Proof & Tamper Detection (`ReportRegistry.sol`)
Once a research report is generated, the backend computes a `SHA-256` fingerprint over `{ sessionId, prompt, paymentTxHashes, finalReport }` and anchors it on **Base Sepolia** via `ReportRegistry.anchorReport`. Users can verify report integrity or test tamper detection via `POST /api/reports/:sessionId/verify` or the **Security & Web3** page (`/security`).

### 4. Authentication & Full Database Persistence
- **Email & Password Auth** (`POST /api/auth/register`, `POST /api/auth/login`) with `scrypt` password hashing and HMAC-SHA256 bearer tokens.
- **Auto-Login Demo Account** (`POST /api/auth/demo`): Automatically signs in reviewers on first visit while keeping explicit sign-out and email/password registration functional.
- **Persisted Data:** User profiles, spending limits, AI chat threads (`/api/chat/threads`), agent sessions (`/api/agent/sessions`), and workspace proposals/transactions/rules/preferences (`/api/workspace`) are stored in **MongoDB** (with automatic in-memory `Map` fallback if `MONGODB_URI` is blank or unreachable).

---

## Quick Start (Local Development)

### Prerequisites
- Node.js `v20+`
- Google AI Studio `GEMINI_API_KEY`
- Base Sepolia test wallet (`AGENT_PRIVATE_KEY` funded with Base Sepolia ETH + testnet USDC) & deployed `ReportRegistry.sol` address (`REGISTRY_CONTRACT_ADDRESS`) for live onchain settlement

### 1. Backend (`server/`)
```bash
cd server
npm install
```
Create `server/.env`:
```env
NODE_ENV=development
PORT=5000
FRONTEND_ORIGIN=http://localhost:8080,http://localhost:5173,http://localhost:3000

AUTH_SECRET=your_64_char_random_hex_secret
DEMO_USER_NAME=Demo Reviewer
DEMO_USER_EMAIL=demo@thryvora.ai
DEMO_USER_PASSWORD=DemoPass@123

MONGODB_URI=your_mongodb_connection_string

GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.8-flash

CHAIN_ID=84532
BASE_SEPOLIA_RPC_URL=https://sepolia.base.org
USDC_CONTRACT_ADDRESS=0x036CbD53842c5426634e7929541eC2318f3dCF7e
AGENT_PRIVATE_KEY=0x...
PROVIDER_WALLET_ADDRESS=0x...
REGISTRY_CONTRACT_ADDRESS=0x...

GOPLUS_BASE_URL=https://api.gopluslabs.io/api/v1
```
Start the backend:
```bash
npm run dev
```

### 2. Frontend (`frontend/`)
```bash
cd frontend
npm install
```
Create `frontend/.env`:
```env
VITE_API_BASE_URL=http://localhost:5000
```
Start the frontend:
```bash
npm run dev
```
Open `http://localhost:8080/` in your browser.

---

## REST API Overview

| Method & Path | Purpose |
| :--- | :--- |
| `GET /health` | Server health, chain ID, and active DB mode (`mongodb` / `in-memory`) |
| `POST /api/auth/register` | Register a new email/password account |
| `POST /api/auth/login` | Sign in with email and password |
| `POST /api/auth/demo` | Sign into the seeded Demo Account |
| `GET /api/auth/me` | Fetch current authenticated user |
| `PUT /api/auth/profile` | Update user profile in DB |
| `GET / PUT /api/workspace` | Load or save workspace proposals, transactions, limits, rules, and preferences |
| `GET / POST /api/chat/threads` | List or save AI chat conversation history in DB |
| `DELETE /api/chat/threads/:threadId` | Delete a saved AI chat thread |
| `GET /api/wallet` | Fetch agent Base Sepolia ETH & USDC balances |
| `POST /api/agent/run` | Run Gemini agent with Policy Firewall & HTTP 402 settlement |
| `POST /api/agent/approve` | Approve or reject an escalated payment and resume the agent |
| `GET /api/agent/sessions` | List agent execution sessions |
| `POST /api/reports/:sessionId/verify` | Verify SHA-256 report proof onchain against `ReportRegistry.sol` |

---

## Testing
```bash
# Frontend TypeScript check & Vitest suite
cd frontend
npx tsc --noEmit
npm test

# Backend syntax check
cd ../server
node --check src/index.js
```

---

## Deployment Notes
- **Backend (`server/` on Render / Railway / Fly.io):** Set Root Directory to `server`, Build Command `npm install`, Start Command `npm start`, configure the environment variables above, add your deployed frontend origin to `FRONTEND_ORIGIN`, and whitelist your server IP in MongoDB Atlas Network Access.
- **Frontend (`frontend/` on Vercel / Netlify):** Set Root Directory to `frontend` and set `VITE_API_BASE_URL` to your deployed backend URL.
