import { createFileRoute } from "@tanstack/react-router";
import { AuthPage } from "@/components/auth-page";
export const Route = createFileRoute("/forgot-password")({
  head: () => ({
    meta: [
      { title: "Demo Password Reset | THRYVORA" },
      {
        name: "description",
        content: "Explore the frontend-only THRYVORA demo password reset experience.",
      },
      { property: "og:title", content: "Demo Password Reset | THRYVORA" },
      {
        property: "og:description",
        content: "Delegate. Approve. Pay. A frontend-only demo experience.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});
function Page() {
  return <AuthPage mode="forgot" />;
}
