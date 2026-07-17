import { BrandMark } from "./components/BrandMark";
import { DiscussionScreen } from "./screens/DiscussionScreen";
import { HomeScreen } from "./screens/HomeScreen";
import { PassGateScreen } from "./screens/PassGateScreen";
import { RevealScreen } from "./screens/RevealScreen";
import { SetupScreen } from "./screens/SetupScreen";
import { VoteScreen } from "./screens/VoteScreen";
import { useSessionStore } from "./store/clientStore";

function ScreenPlaceholder({ label }: { label: string }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
      <BrandMark compact />
      <p className="text-sm uppercase tracking-[0.2em] text-[var(--muted)]">
        {label}
      </p>
    </div>
  );
}

export function AppRouter() {
  const boot = useSessionStore((s) => s.boot);
  const uiRoute = useSessionStore((s) => s.uiRoute);
  const phase = useSessionStore((s) => s.phase);
  const revealUnlocked = useSessionStore((s) => s.revealUnlocked);

  if (boot === "home") {
    return <HomeScreen />;
  }

  if (uiRoute === "setup" || phase === "setup") {
    return <SetupScreen />;
  }

  switch (phase) {
    case "dealing":
      return revealUnlocked ? <RevealScreen /> : <PassGateScreen />;
    case "discussion":
      return <DiscussionScreen />;
    case "voting":
      return <VoteScreen />;
    case "results":
      return <ScreenPlaceholder label="results" />;
    case "sessionEnd":
      return <ScreenPlaceholder label="session-end" />;
    default:
      return <SetupScreen />;
  }
}
