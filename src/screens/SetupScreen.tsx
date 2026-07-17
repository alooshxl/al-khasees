import { useMemo, useState } from "react";
import { Trash2, UserPlus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "../components/Button";
import {
  goToHome,
  useSessionStore,
} from "../store/clientStore";

function normalizeName(name: string): string {
  return name.trim().toLocaleLowerCase("ar");
}

export function SetupScreen() {
  const { t } = useTranslation();
  const locale = useSessionStore((s) => s.locale);
  const players = useSessionStore((s) => s.players);
  const villainCount = useSessionStore((s) => s.villainCount);
  const addPlayer = useSessionStore((s) => s.addPlayer);
  const removePlayer = useSessionStore((s) => s.removePlayer);
  const setVillainCount = useSessionStore((s) => s.setVillainCount);
  const startRound = useSessionStore((s) => s.startRound);

  const [draftName, setDraftName] = useState("");
  const [error, setError] = useState<string | null>(null);

  const duplicateNames = useMemo(() => {
    const seen = new Set<string>();
    const dups = new Set<string>();
    for (const player of players) {
      const key = normalizeName(player.displayName);
      if (!key) continue;
      if (seen.has(key)) dups.add(key);
      else seen.add(key);
    }
    return dups;
  }, [players]);

  const canAdd =
    draftName.trim().length > 0 &&
    players.length < 12 &&
    !players.some(
      (p) => normalizeName(p.displayName) === normalizeName(draftName),
    );

  const canStart =
    players.length >= 4 &&
    players.length <= 12 &&
    duplicateNames.size === 0 &&
    players.every((p) => p.displayName.trim().length > 0) &&
    !(villainCount === 2 && players.length < 8);

  function msg(ar: string, en: string): string {
    return locale === "ar" ? ar : en;
  }

  function handleAdd() {
    const name = draftName.trim();
    if (!name) {
      setError(msg("اكتب اسماً أولاً.", "Enter a name first."));
      return;
    }
    if (players.length >= 12) {
      setError(msg("الحد الأقصى ١٢ لاعباً.", "Maximum 12 players."));
      return;
    }
    if (
      players.some((p) => normalizeName(p.displayName) === normalizeName(name))
    ) {
      setError(msg("هذا الاسم مكرر.", "That name is already taken."));
      return;
    }
    addPlayer({ id: crypto.randomUUID(), displayName: name });
    setDraftName("");
    setError(null);
  }

  return (
    <div className="flex flex-1 flex-col gap-6 px-5 pb-8 pt-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-2xl font-semibold">{t("setup.title")}</h2>
        <button
          type="button"
          className="text-sm text-[var(--muted)] underline-offset-4 hover:text-[var(--text)] hover:underline"
          onClick={goToHome}
        >
          {t("common.back")}
        </button>
      </div>

      <p className="text-sm text-[var(--muted)]">{t("setup.tipBest")}</p>

      <section className="flex flex-col gap-3">
        <h3 className="text-sm font-medium uppercase tracking-[0.14em] text-[var(--muted)]">
          {t("setup.players")} ({players.length}/12)
        </h3>

        <ul className="flex flex-col gap-2">
          {players.map((player) => {
            const isDup = duplicateNames.has(normalizeName(player.displayName));
            return (
              <li
                key={player.id}
                className={`flex items-center justify-between gap-3 rounded-xl px-3 py-3 ${
                  isDup
                    ? "bg-[color-mix(in_oklab,var(--danger)_18%,var(--surface))]"
                    : "bg-[var(--surface)]"
                }`}
              >
                <span className="truncate font-medium">{player.displayName}</span>
                <button
                  type="button"
                  className="rounded-lg p-2 text-[var(--muted)] hover:bg-black/25 hover:text-[var(--danger)]"
                  onClick={() => removePlayer(player.id)}
                  aria-label={`remove ${player.displayName}`}
                >
                  <Trash2 className="size-5" />
                </button>
              </li>
            );
          })}
        </ul>

        <div className="flex gap-2">
          <input
            value={draftName}
            onChange={(event) => {
              setDraftName(event.target.value);
              if (error) setError(null);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                handleAdd();
              }
            }}
            placeholder={t("setup.addPlayer")}
            className="min-h-14 flex-1 rounded-xl border border-[color-mix(in_oklab,var(--text)_14%,transparent)] bg-[var(--surface)] px-4 text-lg text-[var(--text)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--accent)]"
            maxLength={24}
          />
          <button
            type="button"
            className="flex min-h-14 min-w-14 items-center justify-center rounded-xl bg-[var(--surface)] text-[var(--accent)] disabled:opacity-40"
            onClick={handleAdd}
            disabled={!canAdd}
            aria-label={t("setup.addPlayer")}
          >
            <UserPlus className="size-6" />
          </button>
        </div>
        {error ? (
          <p className="text-sm text-[var(--danger)]" role="alert">
            {error}
          </p>
        ) : null}
      </section>

      <section className="flex flex-col gap-3">
        <h3 className="text-sm font-medium uppercase tracking-[0.14em] text-[var(--muted)]">
          {t("setup.villains")}
        </h3>
        <div className="grid grid-cols-2 gap-2">
          <Button
            variant={villainCount === 1 ? "primary" : "secondary"}
            onClick={() => setVillainCount(1)}
          >
            1
          </Button>
          <Button
            variant={villainCount === 2 ? "primary" : "secondary"}
            onClick={() => setVillainCount(2)}
            disabled={players.length < 8}
          >
            2
          </Button>
        </div>
        {players.length < 8 ? (
          <p className="text-xs text-[var(--muted)]">
            {msg(
              "خيار الخسيسين الاثنين يتاح مع ٨ لاعبين فأكثر.",
              "Two villains unlock at 8+ players.",
            )}
          </p>
        ) : null}
      </section>

      <div className="mt-auto flex flex-col gap-2 pt-4">
        <Button onClick={startRound} disabled={!canStart}>
          {t("setup.startRound")}
        </Button>
        {!canStart && players.length > 0 ? (
          <p className="text-center text-xs text-[var(--muted)]">
            {players.length < 4
              ? msg("يلزم ٤ لاعبين على الأقل.", "Need at least 4 players.")
              : duplicateNames.size > 0
                ? msg("أزل الأسماء المكررة.", "Remove duplicate names.")
                : null}
          </p>
        ) : null}
      </div>
    </div>
  );
}
