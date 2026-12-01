import { useCallback, useMemo, useState, type ReactNode } from "react";
import { I18nProvider } from "react-aria-components";
import { useTranslation } from "react-i18next";
import {
  applyLanguage,
  applyPreference,
  readPreferences,
  type Language,
  type Preferences,
} from "./preferences";
import { PreferencesContext } from "./usePreferences";

const LOCALES: Record<Language, string> = { en: "en-US", ar: "ar-JO" };

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const { i18n } = useTranslation();
  const [preferences, setPreferences] = useState(readPreferences);
  const language: Language = i18n.language === "ar" ? "ar" : "en";

  const setPreference = useCallback(
    <Name extends keyof Preferences>(name: Name, value: Preferences[Name]) => {
      applyPreference(name, value);
      setPreferences((current) => ({ ...current, [name]: value }));
    },
    [],
  );

  const setLanguage = useCallback(
    (next: Language) => {
      applyLanguage(next);
      void i18n.changeLanguage(next);
    },
    [i18n],
  );

  const value = useMemo(
    () => ({ ...preferences, language, setPreference, setLanguage }),
    [preferences, language, setPreference, setLanguage],
  );

  return (
    <PreferencesContext value={value}>
      <I18nProvider locale={LOCALES[language]}>{children}</I18nProvider>
    </PreferencesContext>
  );
}
