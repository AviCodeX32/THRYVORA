import { createFileRoute } from "@tanstack/react-router";
import { SecurityWeb3Page } from "@/components/security-web3-page";

export const Route = createFileRoute("/security")({
  head: () => ({
    meta: [
      { title: "Security & Web3 | THRYVORA" },
      {
        name: "description",
        content:
          "Live GuardPay AI Policy Firewall, HTTP 402 settlement, and Base Sepolia report verification.",
      },
    ],
  }),
  component: SecurityWeb3Page,
});
