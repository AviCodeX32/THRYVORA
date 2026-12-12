import { createFileRoute } from "@tanstack/react-router";
import { PermissionsPage } from "@/components/permissions-page";
export const Route = createFileRoute("/permissions")({
  head: () => ({
    meta: [
      { title: "Spending Permissions | THRYVORA" },
      {
        name: "description",
        content: "Manage demo spending limits, merchant permissions and category controls.",
      },
      { property: "og:title", content: "Spending Permissions | THRYVORA" },
      {
        property: "og:description",
        content: "Manage demo spending limits, merchant permissions and category controls.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PermissionsPage,
});
