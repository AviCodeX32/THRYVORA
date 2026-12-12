import { createFileRoute } from "@tanstack/react-router";
import { AuthPage } from "@/components/auth-page";
export const Route = createFileRoute("/register")({
  head: () => ({
    meta: [
      { title: "Demo Registration | THRYVORA" },
      {
        name: "description",
        content: "Explore the frontend-only THRYVORA demo registration experience.",
      },
      { property: "og:title", content: "Demo Registration | THRYVORA" },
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
  return <AuthPage mode="register" />;
}
