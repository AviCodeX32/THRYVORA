
import { useDemo } from "./demo-provider";

export function Brand({ className = "brand-logo" }: { className?: string }) {
  const { theme } = useDemo();

  return (
    <img
      className={className}
      src={
        theme === "dark"
          ? "/images/thryvora-logo-dark-full.png"
          : "/images/thryvora-logo-light-full.png"
      }
      alt="THRYVORA — Delegate. Approve. Pay."
    />
  );
}
