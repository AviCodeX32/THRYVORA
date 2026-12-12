import {
  formatEther,
  formatUnits,
  getAddress,
  isAddress,
  parseEventLogs,
  parseUnits,
} from "viem";
import {
  ERC20_ABI,
  REPORT_REGISTRY_ABI,
  getAgentAccount,
  getPublicClient,
  getWalletClient,
  getWeb3Config,
} from "../config/web3.js";

const BASESCAN_TX_PREFIX = "https://sepolia.basescan.org/tx/";
const BASESCAN_ADDR_PREFIX = "https://sepolia.basescan.org/address/";

export async function getWalletOverview() {
  const account = getAgentAccount();
  const publicClient = getPublicClient();
  const { usdcAddress, chainId } = getWeb3Config();

  const [ethRaw, usdcRaw] = await Promise.all([
    publicClient.getBalance({ address: account.address }),
    publicClient.readContract({
      address: getAddress(usdcAddress),
      abi: ERC20_ABI,
      functionName: "balanceOf",
      args: [account.address],
    }),
  ]);

  return {
    address: account.address,
    chainId,
    network: "Base Sepolia",
    ethBalance: formatEther(ethRaw),
    usdcBalance: formatUnits(usdcRaw, 6),
    baseScanAddressUrl: `${BASESCAN_ADDR_PREFIX}${account.address}`,
  };
}

export async function transferUsdc(recipient, amountUsdc) {
  if (!isAddress(recipient)) {
    throw new Error(`Invalid recipient address: ${recipient}`);
  }

  const normalizedRecipient = getAddress(recipient);
  const amountUnits = parseUnits(String(amountUsdc), 6);
  if (amountUnits <= 0n) {
    throw new Error(`Invalid USDC transfer amount: ${amountUsdc}`);
  }

  const { usdcAddress } = getWeb3Config();
  const publicClient = getPublicClient();
  const walletClient = getWalletClient();

  const txHash = await walletClient.writeContract({
    address: getAddress(usdcAddress),
    abi: ERC20_ABI,
    functionName: "transfer",
    args: [normalizedRecipient, amountUnits],
  });

  const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash });
  if (receipt.status !== "success") {
    throw new Error(`USDC transfer transaction reverted onchain: ${txHash}`);
  }

  return {
    txHash,
    receipt,
    baseScanUrl: `${BASESCAN_TX_PREFIX}${txHash}`,
  };
}

export async function verifyUsdcPaymentTx({
  txHash,
  minAmountUsdc,
  expectedRecipient,
}) {
  if (!txHash || !/^0x[a-fA-F0-9]{64}$/.test(txHash)) {
    return { verified: false, reason: "Malformed transaction hash format" };
  }

  if (!isAddress(expectedRecipient)) {
    return { verified: false, reason: "Invalid expected recipient address" };
  }

  const { usdcAddress } = getWeb3Config();
  const publicClient = getPublicClient();

  let receipt;
  try {
    receipt = await publicClient.getTransactionReceipt({ hash: txHash });
  } catch (err) {
    return {
      verified: false,
      reason: `Transaction receipt not found on Base Sepolia: ${err.message}`,
    };
  }

  if (receipt.status !== "success") {
    return { verified: false, reason: "Transaction did not succeed onchain" };
  }

  const normalizedUsdc = getAddress(usdcAddress).toLowerCase();
  const normalizedRecipient = getAddress(expectedRecipient).toLowerCase();
  const minUnits = parseUnits(String(minAmountUsdc), 6);

  const usdcLogs = receipt.logs.filter(
    (log) => log.address.toLowerCase() === normalizedUsdc
  );

  const parsedTransfers = parseEventLogs({
    abi: ERC20_ABI,
    eventName: "Transfer",
    logs: usdcLogs,
    strict: false,
  });

  const matchingTransfer = parsedTransfers.find((evt) => {
    const to = evt.args?.to?.toLowerCase();
    const value = evt.args?.value ?? 0n;
    return to === normalizedRecipient && value >= minUnits;
  });

  if (!matchingTransfer) {
    return {
      verified: false,
      reason: `No USDC Transfer event of at least ${minAmountUsdc} USDC to ${expectedRecipient} found in tx ${txHash}`,
    };
  }

  return {
    verified: true,
    txHash,
    from: matchingTransfer.args.from,
    to: matchingTransfer.args.to,
    value: matchingTransfer.args.value.toString(),
    amountUsdc: formatUnits(matchingTransfer.args.value, 6),
  };
}

export async function anchorReportOnchain(sessionId, reportHash) {
  const { registryAddress } = getWeb3Config();
  if (!registryAddress || !isAddress(registryAddress)) {
    throw new Error(
      "REGISTRY_CONTRACT_ADDRESS is missing or invalid in .env. Please deploy ReportRegistry.sol on Base Sepolia first."
    );
  }

  const publicClient = getPublicClient();
  const walletClient = getWalletClient();

  const anchorTxHash = await walletClient.writeContract({
    address: getAddress(registryAddress),
    abi: REPORT_REGISTRY_ABI,
    functionName: "anchorReport",
    args: [sessionId, reportHash],
  });

  const receipt = await publicClient.waitForTransactionReceipt({
    hash: anchorTxHash,
  });

  if (receipt.status !== "success") {
    throw new Error(`anchorReport transaction reverted onchain: ${anchorTxHash}`);
  }

  return {
    anchorTxHash,
    anchorBaseScanUrl: `${BASESCAN_TX_PREFIX}${anchorTxHash}`,
  };
}

export async function verifyReportOnchain(sessionId, expectedHash) {
  const { registryAddress } = getWeb3Config();
  if (!registryAddress || !isAddress(registryAddress)) {
    throw new Error(
      "REGISTRY_CONTRACT_ADDRESS is missing or invalid in .env. Cannot verify report onchain."
    );
  }

  const publicClient = getPublicClient();
  const normalizedRegistry = getAddress(registryAddress);

  const [isValid, proof] = await Promise.all([
    publicClient.readContract({
      address: normalizedRegistry,
      abi: REPORT_REGISTRY_ABI,
      functionName: "verifyReport",
      args: [sessionId, expectedHash],
    }),
    publicClient.readContract({
      address: normalizedRegistry,
      abi: REPORT_REGISTRY_ABI,
      functionName: "proofs",
      args: [sessionId],
    }),
  ]);

  const [onchainHash, agent, timestamp] = proof;

  return {
    isValid: Boolean(isValid),
    onchainHash,
    agent,
    timestamp: Number(timestamp),
  };
}
