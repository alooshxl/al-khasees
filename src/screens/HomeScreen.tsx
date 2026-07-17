import { useState } from "react";
import { useTranslation } from "react-i18next";
import { BrandMark } from "../components/BrandMark";
import { Button } from "../components/Button";
import { HowToPlayModal } from "../components/HowToPlayModal";
import {
  goToSetup,
  useSessionStore,
} from "../store/clientStore";

export function HomeScreen() {
  const { t } = useTranslation();
  const locale = useSessionStore((s) => s.locale);
  const setLocale = useSessionStore((s) => s.setLocale);
  const [howToOpen, setHowToOpen] = useState(false);

  return (
    <div className="flex flex-1 flex-col px-6 pb-8 pt-12">
      <div className="flex flex-1 flex-col items-center justify-center gap-10">
        <BrandMark />
        <p className="max-w-xs text-center text-[var(--muted)]">
          {locale === "ar"
            ? "لعبة خيانة هادئة… على هاتف واحد."
            : "A quiet betrayal… on one shared phone."}
        </p>
      </div>

      <div className="flex flex-col gap-3">
        <Button onClick={goToSetup}>{t("home.start")}</Button>
        <Button variant="secondary" onClick={() => setHowToOpen(true)}>
          {t("home.howTo")}
        </Button>
        <Button
          variant="secondary"
          onClick={() => setLocale(locale === "ar" ? "en" : "ar")}
        >
          {t("home.language")}
        </Button>
      </div>

      <HowToPlayModal open={howToOpen} onClose={() => setHowToOpen(false)} />
    </div>
  );
}
