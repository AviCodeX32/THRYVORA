import { createFileRoute } from "@tanstack/react-router";
import { AssistantPage } from "@/components/assistant-page";
export const Route = createFileRoute("/assistant")({
  head: () => ({
    meta: [
      { title: "AI Assistant | THRYVORA" },
      {
        name: "description",
        content: "Simulate natural-language payment proposals with explicit user approval.",
      },
      { property: "og:title", content: "AI Assistant | THRYVORA" },
      {
        property: "og:description",
        content: "Simulate natural-language payment proposals with explicit user approval.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AssistantPage,
});
