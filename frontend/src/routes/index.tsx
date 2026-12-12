import { createFileRoute } from "@tanstack/react-router";
import { Dashboard } from "@/components/dashboard";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dashboard | THRYVORA" },
      {
        name: "description",
        content: "Your THRYVORA demo wallet, spending insights and payment approvals at a glance.",
      },
      { property: "og:title", content: "Dashboard | THRYVORA" },
      {
        property: "og:description",
        content: "Explore your demo wallet, spending insights and payment approvals.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Dashboard,
});
