import { createFileRoute } from "@tanstack/react-router";
import { SettingsPage } from "@/components/settings-page";
export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings | THRYVORA" },
      { name: "description", content: "Manage your THRYVORA demo profile, theme and preferences." },
      { property: "og:title", content: "Settings | THRYVORA" },
      {
        property: "og:description",
        content: "Manage your THRYVORA demo profile, theme and preferences.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SettingsPage,
});
