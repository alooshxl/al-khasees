import { DiscussionScreen } from "./screens/DiscussionScreen";
import { HomeScreen } from "./screens/HomeScreen";
import { PassGateScreen } from "./screens/PassGateScreen";
import { ResultsScreen } from "./screens/ResultsScreen";
import { RevealScreen } from "./screens/RevealScreen";
import { SessionEndScreen } from "./screens/SessionEndScreen";
import { SetupScreen } from "./screens/SetupScreen";
import { VoteScreen } from "./screens/VoteScreen";
import { useSessionStore } from "./store/clientStore";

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
      return <ResultsScreen />;
    case "sessionEnd":
      return <SessionEndScreen />;
    default:
      return <SetupScreen />;
  }
}
