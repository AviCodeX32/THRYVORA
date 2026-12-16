import { createPublicClient, createWalletClient, http, parseAbi } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { baseSepolia } from "viem/chains";

export const DEFAULT_USDC_ADDRESS = "0x036CbD53842c5426634e7929541eC2318f3dCF7e";

export const ERC20_ABI = parseAbi([
  "function balanceOf(address owner) view returns (uint256)",
  "function decimals() view returns (uint8)",
  "function transfer(address to, uint256 amount) returns (bool)",
  "event Transfer(address indexed from, address indexed to, uint256 value)",
]);

export const REPORT_REGISTRY_ABI = [
  {
    type: "function",
    name: "proofs",
    stateMutability: "view",
    inputs: [{ name: "sessionId", type: "string" }],
    outputs: [
      { name: "reportHash", type: "bytes32" },
      { name: "agent", type: "address" },
      { name: "timestamp", type: "uint256" },
    ],
  },
  {
    type: "function",
    name: "anchorReport",
    stateMutability: "nonpayable",
    inputs: [
      { name: "sessionId", type: "string" },
      { name: "reportHash", type: "bytes32" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "verifyReport",
    stateMutability: "view",
    inputs: [
      { name: "sessionId", type: "string" },
      { name: "expectedHash", type: "bytes32" },
    ],
    outputs: [{ name: "", type: "bool" }],
  },
  {
    type: "event",
    name: "ReportAnchored",
    inputs: [
      { name: "sessionId", type: "string", indexed: true },
      { name: "reportHash", type: "bytes32", indexed: false },
      { name: "agent", type: "address", indexed: true },
      { name: "timestamp", type: "uint256", indexed: false },
    ],
  },
];

export function getWeb3Config() {
  return {
    rpcUrl: process.env.BASE_SEPOLIA_RPC_URL?.trim() || "https://sepolia.base.org",
    chainId: Number(process.env.CHAIN_ID || 84532),
    usdcAddress: process.env.USDC_CONTRACT_ADDRESS?.trim() || DEFAULT_USDC_ADDRESS,
    registryAddress: process.env.REGISTRY_CONTRACT_ADDRESS?.trim() || "",
    providerWalletAddress: process.env.PROVIDER_WALLET_ADDRESS?.trim() || "",
  };
}

let cachedPublicClient = null;

export function getPublicClient() {
  if (!cachedPublicClient) {
    const { rpcUrl } = getWeb3Config();
    cachedPublicClient = createPublicClient({
      chain: baseSepolia,
      transport: http(rpcUrl, { timeout: 15_000 }),
    });
  }
  return cachedPublicClient;
}

export function getAgentAccount() {
  const rawKey = process.env.AGENT_PRIVATE_KEY?.trim();
  if (!rawKey) {
    throw new Error(
      "AGENT_PRIVATE_KEY is missing in .env. Please provide a Base Sepolia private key or generate one first."
    );
  }
  const normalizedKey = rawKey.startsWith("0x") ? rawKey : `0x${rawKey}`;
  return privateKeyToAccount(normalizedKey);
}

export function getWalletClient() {
  const account = getAgentAccount();
  const { rpcUrl } = getWeb3Config();
  return createWalletClient({
    account,
    chain: baseSepolia,
    transport: http(rpcUrl, { timeout: 15_000 }),
  });
}
