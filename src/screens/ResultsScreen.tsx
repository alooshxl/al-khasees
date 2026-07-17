import { useMemo } from "react";
import { ScrollText, ShieldAlert } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "../components/Button";
import { useSessionStore } from "../store/clientStore";
import type { PlayerId, RoundOutcome } from "../domain/types";

const outcomeAccent: Record<RoundOutcome, string> = {
  EXPOSED: "bg-[color-mix(in_oklab,var(--ok)_22%,var(--surface))] text-[var(--ok)]",
  ESCAPED: "bg-[color-mix(in_oklab,var(--danger)_22%,var(--surface))] text-[var(--danger)]",
  SPLIT: "bg-[color-mix(in_oklab,var(--accent)_22%,var(--surface))] text-[var(--accent)]",
};

export function ResultsScreen() {
  const { t } = useTranslation();
  const players = useSessionStore((s) => s.players);
  const word = useSessionStore((s) => s.word);
  const villainIds = useSessionStore((s) => s.villainIds);
  const votes = useSessionStore((s) => s.votes);
  const lastScore = useSessionStore((s) => s.lastScore);
  const sessionScores = useSessionStore((s) => s.sessionScores);
  const playerName = useSessionStore((s) => s.playerName);
  const newRound = useSessionStore((s) => s.newRound);
  const endSession = useSessionStore((s) => s.endSession);

  const voteByVoter = useMemo(() => {
    const map = new Map<PlayerId, PlayerId>();
    for (const vote of votes) {
      map.set(vote.voterId, vote.targetId);
    }
    return map;
  }, [votes]);

  if (!lastScore || !word) {
    return null;
  }

  const outcome = lastScore.outcome;
  const villainNames = villainIds.map((id) => playerName(id)).filter(Boolean);

  return (
    <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-5 pb-8 pt-6">
      <div
        className={`rounded-2xl px-4 py-5 text-center ${outcomeAccent[outcome]}`}
        role="status"
      >
        <p className="text-2xl font-bold tracking-wide">
          {t(`results.${outcome}`)}
        </p>
      </div>

      <section className="flex flex-col items-center gap-2 text-center">
        <p className="text-sm uppercase tracking-[0.16em] text-[var(--muted)]">
          {t("results.wordWas")}
        </p>
        <p className="text-3xl font-bold">{word.ar}</p>
        <p className="text-xl text-[var(--muted)]">{word.en}</p>
      </section>

      <section className="rounded-xl bg-[var(--surface)] px-4 py-4">
        <div className="mb-2 flex items-center gap-2 text-[var(--danger)]">
          <ShieldAlert className="size-5" strokeWidth={1.75} />
          <h3 className="font-semibold">{t("results.villains")}</h3>
        </div>
        <p className="text-lg font-medium">{villainNames.join(" · ")}</p>
        {villainIds.length === 2 ? (
          <p className="mt-2 text-sm text-[var(--muted)]">
            {t("results.twoVillainsNote")}
          </p>
        ) : null}
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex items-center gap-2 text-[var(--muted)]">
          <ScrollText className="size-5" strokeWidth={1.75} />
          <h3 className="font-semibold text-[var(--text)]">
            {t("results.receipts")}
          </h3>
        </div>

        <ul className="flex flex-col gap-2">
          {players.map((player) => {
            const targetId = voteByVoter.get(player.id);
            const delta = lastScore.deltas[player.id] ?? 0;
            const reasons = lastScore.reasons[player.id] ?? [];
            const signed =
              delta > 0 ? `+${delta}` : delta < 0 ? `${delta}` : "0";

            return (
              <li
                key={player.id}
                className="rounded-xl bg-[var(--surface)] px-4 py-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">
                      {player.displayName}
                    </p>
                    <p className="text-sm text-[var(--muted)]">
                      {targetId
                        ? t("results.votedFor", {
                            name: playerName(targetId),
                          })
                        : "—"}
                    </p>
                    {reasons.length > 0 ? (
                      <p className="mt-1 text-xs text-[var(--accent)]">
                        {reasons.map((key) => t(key)).join(" · ")}
                      </p>
                    ) : null}
                    <p className="mt-1 text-xs text-[var(--muted)]">
                      {t("results.sessionScore", {
                        score: sessionScores[player.id] ?? 0,
                      })}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 text-lg font-bold ${
                      delta > 0
                        ? "text-[var(--ok)]"
                        : delta < 0
                          ? "text-[var(--danger)]"
                          : "text-[var(--muted)]"
                    }`}
                  >
                    {t("results.delta", { delta: signed })}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <div className="mt-auto flex flex-col gap-2 pt-2">
        <Button onClick={newRound}>{t("results.newRound")}</Button>
        <Button variant="secondary" onClick={endSession}>
          {t("results.endSession")}
        </Button>
      </div>
    </div>
  );
}
