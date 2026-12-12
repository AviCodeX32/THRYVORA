import { createFileRoute } from "@tanstack/react-router";
import { ApprovalsPage } from "@/components/approvals-page";
export const Route = createFileRoute("/approvals")({
  head: () => ({
    meta: [
      { title: "Payment Approvals | THRYVORA" },
      {
        name: "description",
        content: "Review, approve or reject mock payment proposals with full transparency.",
      },
      { property: "og:title", content: "Payment Approvals | THRYVORA" },
      {
        property: "og:description",
        content: "Review, approve or reject mock payment proposals with full transparency.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ApprovalsPage,
});
