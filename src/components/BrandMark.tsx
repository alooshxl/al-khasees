import { EyeOff } from "lucide-react";
import { useTranslation } from "react-i18next";

type BrandMarkProps = {
  compact?: boolean;
};

export function BrandMark({ compact = false }: BrandMarkProps) {
  const { t } = useTranslation();

  return (
    <div
      className={`flex flex-col items-center text-center ${compact ? "gap-2" : "gap-4"}`}
    >
      <div
        className={`flex items-center justify-center rounded-full bg-[color-mix(in_oklab,var(--accent)_18%,transparent)] text-[var(--accent)] ${
          compact ? "size-12" : "size-20"
        }`}
        aria-hidden
      >
        <EyeOff className={compact ? "size-6" : "size-10"} strokeWidth={1.75} />
      </div>
      <h1
        className={`font-semibold tracking-wide text-[var(--text)] ${
          compact ? "text-2xl" : "text-5xl"
        }`}
      >
        {t("app.name")}
      </h1>
    </div>
  );
}
