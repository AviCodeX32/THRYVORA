import { createFileRoute } from "@tanstack/react-router";
import { TransactionsPage } from "@/components/transactions-page";
export const Route = createFileRoute("/transactions")({
  head: () => ({
    meta: [
      { title: "Transaction History | THRYVORA" },
      {
        name: "description",
        content: "Search and filter your mock transaction history in THRYVORA.",
      },
      { property: "og:title", content: "Transaction History | THRYVORA" },
      {
        property: "og:description",
        content: "Search and filter your mock transaction history in THRYVORA.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TransactionsPage,
});
