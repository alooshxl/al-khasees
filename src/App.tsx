import { useEffect } from "react";
import { AppRouter } from "./AppRouter";
import i18n, { applyDocumentDirection } from "./i18n";
import { sessionStore, useSessionStore } from "./store/clientStore";

function App() {
  const locale = useSessionStore((s) => s.locale);
  const phase = useSessionStore((s) => s.phase);

  useEffect(() => {
    sessionStore.getState().hydrate();
  }, []);

  useEffect(() => {
    void i18n.changeLanguage(locale);
    applyDocumentDirection(locale);
  }, [locale]);

  useEffect(() => {
    if (phase !== "dealing" && phase !== "voting") return;

    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };

    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [phase]);

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-md flex-col bg-[color-mix(in_oklab,var(--bg)_72%,transparent)] shadow-[0_0_80px_rgba(0,0,0,0.45)]">
      <AppRouter />
    </div>
  );
}

export default App;
