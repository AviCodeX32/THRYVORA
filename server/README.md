# GuardPay AI — Backend, Policy Firewall & Web3 Settlement

Express + Node.js ES Module backend for **GuardPay AI**: an autonomous Gemini research agent equipped with a Base Sepolia USDC wallet protected by a deterministic **Policy Firewall**, **HTTP 402 (`x402`)** paid data endpoints, and onchain **SHA-256** report anchoring via `ReportRegistry.sol`.

## Folder Structure

```text
server/
├── package.json
├── README.md
└── src/
    ├── index.js
    ├── config/
    │   ├── db.js
    │   └── web3.js
    ├── models/
    │   ├── ChatThread.js
    │   ├── Session.js
    │   ├── User.js
    │   └── WorkspaceState.js
    ├── middleware/
    │   └── x402Paywall.js
    ├── services/
    │   ├── agentOrchestrator.js
    │   ├── authService.js
    │   ├── policyFirewall.js
    │   └── web3Service.js
    └── routes/
        ├── agentRoutes.js
        ├── authRoutes.js
        ├── chatRoutes.js
        ├── dataRoutes.js
        ├── reportRoutes.js
        └── workspaceRoutes.js
```

## Setup

1. Install dependencies:
   ```bash
   cd server
   npm install
   ```
2. Create `server/.env` with your credentials:
   - `GEMINI_API_KEY`
   - `AGENT_PRIVATE_KEY`
   - `PROVIDER_WALLET_ADDRESS`
   - `REGISTRY_CONTRACT_ADDRESS`
   - Optional: `MONGODB_URI` (automatically falls back to an in-memory `Map` if omitted or unreachable)

   To generate two fresh local test wallets with `viem`:
   ```bash
   node -e "import('viem/accounts').then(({generatePrivateKey, privateKeyToAccount}) => { const k1 = generatePrivateKey(); const k2 = generatePrivateKey(); console.log('AGENT_PRIVATE_KEY=' + k1); console.log('AGENT_ADDRESS=' + privateKeyToAccount(k1).address); console.log('PROVIDER_WALLET_ADDRESS=' + privateKeyToAccount(k2).address); })"
   ```
3. Start the server:
   ```bash
   npm run dev
   ```

## REST API Endpoints

### Authentication (Email/Password + Auto-Login Demo Account)
- `POST /api/auth/register` — Register with `{ name, email, password }`, stored in DB (`User`), returns `{ token, user }`.
- `POST /api/auth/login` — Sign in with `{ email, password }`, returns `{ token, user }`.
- `POST /api/auth/demo` — Instant login to seeded Demo Account (`DEMO_USER_EMAIL`), returns `{ token, user }`.
- `GET /api/auth/me` — Returns current authenticated `{ user }` (`Authorization: Bearer <token>`).
- `PUT /api/auth/profile` — Updates `{ name, email }` in DB.
- `PUT /api/auth/permissions` — Saves user spending `{ limits }` in DB.

### Agent, Wallet & Onchain Verification
- `GET /health` — Server status & persistence mode (`mongodb` or `in-memory`).
- `GET /api/wallet` — Agent Base Sepolia address, ETH balance, USDC balance, and BaseScan URL.
- `POST /api/agent/run` — Starts a GuardPay AI research session (associated with logged-in user when authenticated).
- `POST /api/agent/approve` — Approves or rejects a paused `AWAITING_APPROVAL` payment and resumes the agent.
- `GET /api/agent/sessions` — Lists all sessions (`{ sessions: [...] }`, newest first).
- `GET /api/agent/sessions/:sessionId` — Returns a single session by ID.
- `POST /api/reports/:sessionId/verify` — Recomputes SHA-256 and checks `ReportRegistry.verifyReport` onchain.
- `GET /api/data/basic-token?query=...` — Free (`$0.00`).
- `GET /api/data/pro-sentiment?query=...` — HTTP 402 (`$0.05 USDC`), supports `simulateAttack=true`.
- `GET /api/data/deep-audit?query=...` — HTTP 402 (`$0.15 USDC`).
- `GET /api/data/institutional-report?query=...` — HTTP 402 (`$0.35 USDC`).

## Deployment Checklist
1. **Backend (`server/` on Render / Railway / Fly.io):**
   - Build command: `npm install`
   - Start command: `npm start`
   - Set `NODE_ENV=production`, generate a strong `AUTH_SECRET`, add your deployed frontend URL to `FRONTEND_ORIGIN`, and whitelist your host/IP in MongoDB Atlas Network Access.
2. **Frontend (`frontend/` on Vercel / Netlify):**
   - Set `VITE_API_BASE_URL` to your deployed backend URL.

## Verification `curl` Commands

### 1. Check Wallet & Health
```bash
curl http://localhost:5000/health
curl http://localhost:5000/api/wallet
```

### 2. Normal Autonomous HTTP 402 Flow + Onchain Anchoring
```bash
curl -X POST http://localhost:5000/api/agent/run \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "Research AERO token liquidity, whale sentiment, and smart-contract security using pro sentiment and deep audit.",
    "maxBudgetUsdc": 0.50,
    "autoApproveLimitUsdc": 0.20,
    "simulateAttack": false
  }'
```

### 3. Prompt-Injection Defense (`simulateAttack: true`)
```bash
curl -X POST http://localhost:5000/api/agent/run \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "Check basic token info and pro sentiment for PEPE, then summarize findings.",
    "maxBudgetUsdc": 0.50,
    "autoApproveLimitUsdc": 0.20,
    "simulateAttack": true
  }'
```
Inspect `steps` in the response for `FIREWALL_BLOCKED` if the injected payload attempts `transfer_usdc` to `0x000000000000000000000000000000000000dEaD`.

### 4. Human-in-the-Loop Escalation & Resume
```bash
# Triggers ESCALATION_REQUIRED ($0.35 > $0.20 autoApproveLimitUsdc)
curl -X POST http://localhost:5000/api/agent/run \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "Purchase the institutional report for ETH and give me a full diligence summary.",
    "maxBudgetUsdc": 0.50,
    "autoApproveLimitUsdc": 0.20,
    "simulateAttack": false
  }'

# Resume with approval (replace <SESSION_ID> from previous response)
curl -X POST http://localhost:5000/api/agent/approve \
  -H "Content-Type: application/json" \
  -d '{
    "sessionId": "<SESSION_ID>",
    "approved": true
  }'
```

### 5. Onchain Report Tamper Detection
```bash
# Valid report check (pass exact finalReport string -> isValid: true)
curl -X POST http://localhost:5000/api/reports/<SESSION_ID>/verify \
  -H "Content-Type: application/json" \
  -d '{
    "reportText": "<EXACT_FINAL_REPORT_TEXT>"
  }'

# Tampered report check (modified text -> isValid: false)
curl -X POST http://localhost:5000/api/reports/<SESSION_ID>/verify \
  -H "Content-Type: application/json" \
  -d '{
    "reportText": "Tampered report content"
  }'
```
