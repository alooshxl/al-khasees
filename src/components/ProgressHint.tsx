import { useTranslation } from "react-i18next";

type ProgressHintProps = {
  current: number;
  total: number;
};

export function ProgressHint({ current, total }: ProgressHintProps) {
  const { t } = useTranslation();

  return (
    <p className="text-center text-sm tracking-wide text-[var(--muted)]">
      {t("gate.progress", { current, total })}
    </p>
  );
}
