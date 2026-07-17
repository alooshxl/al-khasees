import { useMemo } from "react";
import { Trophy } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "../components/Button";
import { useSessionStore } from "../store/clientStore";

export function SessionEndScreen() {
  const { t } = useTranslation();
  const players = useSessionStore((s) => s.players);
  const sessionScores = useSessionStore((s) => s.sessionScores);
  const startNewSession = useSessionStore((s) => s.startNewSession);

  const ranking = useMemo(() => {
    return [...players].sort((a, b) => {
      const scoreA = sessionScores[a.id] ?? 0;
      const scoreB = sessionScores[b.id] ?? 0;
      if (scoreB !== scoreA) return scoreB - scoreA;
      return a.displayName.localeCompare(b.displayName, "ar");
    });
  }, [players, sessionScores]);

  const winner = ranking[0];
  const topScore = winner ? (sessionScores[winner.id] ?? 0) : 0;
  const coWinners = ranking.filter(
    (p) => (sessionScores[p.id] ?? 0) === topScore,
  );

  return (
    <div className="flex flex-1 flex-col gap-6 px-5 pb-8 pt-8">
      <div className="flex flex-col items-center gap-3 text-center">
        <div className="rounded-full bg-[color-mix(in_oklab,var(--accent)_16%,var(--surface))] p-5 text-[var(--accent)]">
          <Trophy className="size-12" strokeWidth={1.5} />
        </div>
        <h2 className="text-2xl font-semibold">{t("session.ranking")}</h2>
        {winner ? (
          <p className="text-lg text-[var(--muted)]">
            {t("session.winner", {
              name: coWinners.map((p) => p.displayName).join(" · "),
            })}
          </p>
        ) : null}
      </div>

      <ol className="flex flex-1 flex-col gap-2">
        {ranking.map((player, index) => {
          const score = sessionScores[player.id] ?? 0;
          const isTop = score === topScore && topScore > 0;
          return (
            <li
              key={player.id}
              className={`flex items-center justify-between gap-3 rounded-xl px-4 py-3 ${
                isTop
                  ? "bg-[color-mix(in_oklab,var(--accent)_14%,var(--surface))]"
                  : "bg-[var(--surface)]"
              }`}
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="w-7 shrink-0 text-sm font-semibold text-[var(--muted)]">
                  {index + 1}
                </span>
                <span className="truncate font-medium">
                  {player.displayName}
                </span>
              </div>
              <span className="shrink-0 text-lg font-bold tabular-nums">
                {t("session.points", { score })}
              </span>
            </li>
          );
        })}
      </ol>

      <Button onClick={startNewSession}>{t("session.newSession")}</Button>
    </div>
  );
}
