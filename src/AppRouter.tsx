import { BrandMark } from "./components/BrandMark";
import { useSessionStore } from "./store/clientStore";

function ScreenPlaceholder({ label }: { label: string }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
      <p className="text-sm uppercase tracking-[0.2em] text-[var(--muted)]">
        {label}
      </p>
    </div>
  );
}

function HomePlaceholder() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-8 p-6">
      <BrandMark />
    </div>
  );
}

export function AppRouter() {
  const boot = useSessionStore((s) => s.boot);
  const uiRoute = useSessionStore((s) => s.uiRoute);
  const phase = useSessionStore((s) => s.phase);
  const revealUnlocked = useSessionStore((s) => s.revealUnlocked);

  if (boot === "home") {
    return <HomePlaceholder />;
  }

  if (uiRoute === "setup" || phase === "setup") {
    return <ScreenPlaceholder label="setup" />;
  }

  switch (phase) {
    case "dealing":
      return revealUnlocked ? (
        <ScreenPlaceholder label="reveal" />
      ) : (
        <ScreenPlaceholder label="pass-gate" />
      );
    case "discussion":
      return <ScreenPlaceholder label="discussion" />;
    case "voting":
      return <ScreenPlaceholder label="vote" />;
    case "results":
      return <ScreenPlaceholder label="results" />;
    case "sessionEnd":
      return <ScreenPlaceholder label="session-end" />;
    default:
      return <ScreenPlaceholder label="setup" />;
  }
}
