import { Languages } from "lucide-react";
import { usePreferences } from "../preferences/usePreferences";

export function LanguageSwitch() {
  const { language, setLanguage } = usePreferences();
  const isEnglish = language === "en";
  return (
    <button
      type="button"
      lang={isEnglish ? "ar" : "en"}
      onClick={() => setLanguage(isEnglish ? "ar" : "en")}
      className="inline-flex min-h-12 items-center gap-2 rounded-bar px-3 font-semibold hover:bg-surface"
    >
      <Languages aria-hidden className="size-5" />
      {isEnglish ? "العربية" : "English"}
    </button>
  );
}
