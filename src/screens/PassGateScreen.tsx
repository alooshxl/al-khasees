import { Smartphone } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "../components/Button";
import { ProgressHint } from "../components/ProgressHint";
import { useSessionStore } from "../store/clientStore";

export function PassGateScreen() {
  const { t } = useTranslation();
  const passIndex = useSessionStore((s) => s.passIndex);
  const total = useSessionStore((s) =>
    s.phase === "voting" ? s.voteOrder.length : s.dealOrder.length,
  );
  const name = useSessionStore((s) => {
    const id = s.currentPlayerId();
    return id ? s.playerName(id) : "";
  });
  const confirmIdentity = useSessionStore((s) => s.confirmIdentity);

  const current = Math.min(passIndex + 1, Math.max(total, 1));

  return (
    <div className="flex flex-1 flex-col gap-8 px-5 pb-8 pt-8">
      <ProgressHint current={current} total={total} />

      <div className="flex flex-1 flex-col items-center justify-center gap-6 text-center">
        <div className="rounded-full bg-[var(--surface)] p-5 text-[var(--accent)]">
          <Smartphone className="size-12" strokeWidth={1.5} />
        </div>
        <p className="max-w-xs text-lg leading-relaxed text-[var(--muted)]">
          {t("gate.givePhone")}
        </p>
        <p className="text-3xl font-semibold tracking-wide">{name}</p>
      </div>

      <Button onClick={confirmIdentity} disabled={!name}>
        {t("gate.iam", { name })}
      </Button>
    </div>
  );
}
