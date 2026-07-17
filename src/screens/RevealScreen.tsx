import { useEffect } from "react";
import { EyeOff, ShieldAlert } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "../components/Button";
import { ProgressHint } from "../components/ProgressHint";
import { useSessionStore } from "../store/clientStore";

export function RevealScreen() {
  const { t } = useTranslation();
  const passIndex = useSessionStore((s) => s.passIndex);
  const total = useSessionStore((s) => s.dealOrder.length);
  const secretType = useSessionStore((s) => s.currentSecret()?.type ?? null);
  const wordAr = useSessionStore((s) => {
    const secret = s.currentSecret();
    return secret?.type === "word" ? secret.word.ar : null;
  });
  const wordEn = useSessionStore((s) => {
    const secret = s.currentSecret();
    return secret?.type === "word" ? secret.word.en : null;
  });
  const sawRevealTip = useSessionStore((s) => s.tips.sawRevealTip);
  const dismissReveal = useSessionStore((s) => s.dismissReveal);
  const lockReveal = useSessionStore((s) => s.lockReveal);
  const markRevealTipSeen = useSessionStore((s) => s.markRevealTipSeen);

  const current = Math.min(passIndex + 1, Math.max(total, 1));

  useEffect(() => {
    const onBlur = () => {
      lockReveal();
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        lockReveal();
      }
    };

    window.addEventListener("blur", onBlur);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [lockReveal]);

  function handleHide() {
    if (!sawRevealTip) {
      markRevealTipSeen();
    }
    dismissReveal();
  }

  return (
    <div className="flex flex-1 flex-col gap-6 px-5 pb-8 pt-8">
      <ProgressHint current={current} total={total} />

      {!sawRevealTip ? (
        <p
          className="rounded-xl border border-[color-mix(in_oklab,var(--accent)_35%,transparent)] bg-[color-mix(in_oklab,var(--accent)_12%,var(--surface))] px-4 py-3 text-center text-sm text-[var(--text)]"
          role="status"
        >
          {t("reveal.tip")}
        </p>
      ) : null}

      <div className="flex flex-1 flex-col items-center justify-center gap-5 text-center">
        <p className="text-sm uppercase tracking-[0.2em] text-[var(--muted)]">
          {t("reveal.youAre")}
        </p>

        {secretType === "villain" ? (
          <>
            <div className="rounded-full bg-[color-mix(in_oklab,var(--danger)_18%,var(--surface))] p-5 text-[var(--danger)]">
              <ShieldAlert className="size-14" strokeWidth={1.5} />
            </div>
            <p className="text-4xl font-bold tracking-wide text-[var(--danger)]">
              {t("app.name")}
            </p>
          </>
        ) : secretType === "word" ? (
          <>
            <div className="rounded-full bg-[var(--surface)] p-5 text-[var(--accent)]">
              <EyeOff className="size-12" strokeWidth={1.5} />
            </div>
            <p className="text-4xl font-bold leading-tight">{wordAr}</p>
            <p className="text-2xl font-medium text-[var(--muted)]">{wordEn}</p>
          </>
        ) : null}
      </div>

      <Button onClick={handleHide}>{t("reveal.hide")}</Button>
    </div>
  );
}
