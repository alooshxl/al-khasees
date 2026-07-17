import { MessageCircle } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "../components/Button";
import { useSessionStore } from "../store/clientStore";

export function DiscussionScreen() {
  const { t } = useTranslation();
  const villainCount = useSessionStore((s) => s.villainCount);
  const readyToVote = useSessionStore((s) => s.readyToVote);

  return (
    <div className="flex flex-1 flex-col gap-6 px-5 pb-8 pt-8">
      <div className="flex flex-1 flex-col items-center justify-center gap-6 text-center">
        <div className="rounded-full bg-[var(--surface)] p-5 text-[var(--accent)]">
          <MessageCircle className="size-12" strokeWidth={1.5} />
        </div>

        <h2 className="text-3xl font-semibold tracking-wide">
          {t("discussion.title")}
        </h2>

        <p className="max-w-sm text-lg leading-relaxed text-[var(--muted)]">
          {t("discussion.body")}
        </p>

        <div className="flex flex-wrap items-center justify-center gap-2">
          <span className="rounded-lg bg-[var(--surface)] px-3 py-2 text-sm font-medium">
            {t("discussion.category")}
          </span>
          <span className="rounded-lg bg-[var(--surface)] px-3 py-2 text-sm font-medium text-[var(--accent)]">
            {t("discussion.villainCount", { count: villainCount })}
          </span>
        </div>
      </div>

      <Button onClick={readyToVote}>{t("discussion.ready")}</Button>
    </div>
  );
}
