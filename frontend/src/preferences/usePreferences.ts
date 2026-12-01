import { createContext, useContext } from "react";
import type { Language, Preferences } from "./preferences";

interface PreferencesContextValue extends Preferences {
  language: Language;
  setPreference: <Name extends keyof Preferences>(name: Name, value: Preferences[Name]) => void;
  setLanguage: (language: Language) => void;
}

export const PreferencesContext = createContext<PreferencesContextValue | null>(null);

export function usePreferences() {
  const value = useContext(PreferencesContext);
  if (!value) throw new Error("usePreferences needs a PreferencesProvider");
  return value;
}
