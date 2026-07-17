import type { ReactNode } from "react";
import { Vote } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "../components/Button";
import { ProgressHint } from "../components/ProgressHint";
import { PassGateScreen } from "./PassGateScreen";
import { useSessionStore } from "../store/clientStore";
import type { PlayerId } from "../domain/types";

export function VoteScreen() {
  const revealUnlocked = useSessionStore((s) => s.revealUnlocked);
  const voteConfirmedForCurrent = useSessionStore(
    (s) => s.voteConfirmedForCurrent,
  );
  const pendingTargetId = useSessionStore((s) => s.pendingTargetId);

  if (!revealUnlocked) {
    return <PassGateScreen />;
  }

  if (voteConfirmedForCurrent) {
    return <VoteDismissStep />;
  }

  if (pendingTargetId) {
    return <VoteConfirmStep targetId={pendingTargetId} />;
  }

  return <VoteBallotStep />;
}

function VoteShell({ children }: { children: ReactNode }) {
  const passIndex = useSessionStore((s) => s.passIndex);
  const total = useSessionStore((s) => s.voteOrder.length);
  const current = Math.min(passIndex + 1, Math.max(total, 1));

  return (
    <div className="flex flex-1 flex-col gap-5 px-5 pb-8 pt-8">
      <ProgressHint current={current} total={total} />
      {children}
    </div>
  );
}

function VoteBallotStep() {
  const { t } = useTranslation();
  const voterId = useSessionStore((s) => s.currentPlayerId());
  const players = useSessionStore((s) => s.players);
  const sawVoteTip = useSessionStore((s) => s.tips.sawVoteTip);
  const selectTarget = useSessionStore((s) => s.selectTarget);
  const markVoteTipSeen = useSessionStore((s) => s.markVoteTipSeen);

  const candidates = players.filter((p) => p.id !== voterId);

  function handleSelect(targetId: PlayerId) {
    if (!sawVoteTip) {
      markVoteTipSeen();
    }
    selectTarget(targetId);
  }

  return (
    <VoteShell>
      {!sawVoteTip ? (
        <p
          className="rounded-xl border border-[color-mix(in_oklab,var(--accent)_35%,transparent)] bg-[color-mix(in_oklab,var(--accent)_12%,var(--surface))] px-4 py-3 text-center text-sm"
          role="status"
        >
          {t("vote.tip")}
        </p>
      ) : null}

      <div className="flex items-center justify-center gap-2">
        <Vote className="size-5 text-[var(--accent)]" strokeWidth={1.75} />
        <h2 className="text-2xl font-semibold">{t("vote.title")}</h2>
      </div>

      <p className="text-center text-sm text-[var(--muted)]">{t("vote.noSelf")}</p>

      <ul className="flex flex-1 flex-col gap-2">
        {candidates.map((player) => (
          <li key={player.id}>
            <button
              type="button"
              className="min-h-14 w-full rounded-xl bg-[var(--surface)] px-4 text-left text-lg font-medium transition hover:border hover:border-[var(--accent)] hover:bg-[color-mix(in_oklab,var(--accent)_10%,var(--surface))]"
              onClick={() => handleSelect(player.id)}
            >
              {player.displayName}
            </button>
          </li>
        ))}
      </ul>
    </VoteShell>
  );
}

function VoteConfirmStep({ targetId }: { targetId: PlayerId }) {
  const { t } = useTranslation();
  const targetName = useSessionStore((s) => s.playerName(targetId));
  const confirmVote = useSessionStore((s) => s.confirmVote);

  return (
    <VoteShell>
      <div className="flex flex-1 flex-col items-center justify-center gap-6 text-center">
        <p className="text-sm uppercase tracking-[0.18em] text-[var(--muted)]">
          {t("vote.title")}
        </p>
        <p className="text-3xl font-semibold">
          {t("vote.yourVote", { name: targetName })}
        </p>
      </div>
      <Button onClick={confirmVote}>{t("vote.confirm")}</Button>
    </VoteShell>
  );
}

function VoteDismissStep() {
  const { t } = useTranslation();
  const dismissAfterVote = useSessionStore((s) => s.dismissAfterVote);

  return (
    <VoteShell>
      <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
        <p className="max-w-xs text-lg text-[var(--muted)]">{t("gate.givePhone")}</p>
      </div>
      <Button onClick={dismissAfterVote}>{t("vote.pass")}</Button>
    </VoteShell>
  );
}
