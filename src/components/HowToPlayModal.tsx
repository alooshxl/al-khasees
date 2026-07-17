import { X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "./Button";

type HowToPlayModalProps = {
  open: boolean;
  onClose: () => void;
};

const STEPS = ["howto.step1", "howto.step2", "howto.step3", "howto.step4"] as const;

export function HowToPlayModal({ open, onClose }: HowToPlayModalProps) {
  const { t } = useTranslation();

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="howto-title"
      onClick={onClose}
    >
      <div
        className="max-h-[85vh] w-full max-w-md overflow-y-auto rounded-2xl bg-[var(--surface)] p-5 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <h2 id="howto-title" className="text-2xl font-semibold">
            {t("howto.title")}
          </h2>
          <button
            type="button"
            className="rounded-lg p-2 text-[var(--muted)] hover:bg-black/20 hover:text-[var(--text)]"
            onClick={onClose}
            aria-label={t("common.back")}
          >
            <X className="size-5" />
          </button>
        </div>

        <ol className="flex list-decimal flex-col gap-4 ps-5 text-[var(--text)]">
          {STEPS.map((key) => (
            <li key={key} className="leading-relaxed text-[var(--muted)] marker:text-[var(--accent)] marker:font-semibold">
              <span className="text-[var(--text)]">{t(key)}</span>
            </li>
          ))}
        </ol>

        <div className="mt-6">
          <Button variant="secondary" onClick={onClose}>
            {t("common.back")}
          </Button>
        </div>
      </div>
    </div>
  );
}
