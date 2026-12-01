const LANGUAGES = ["en", "ar"] as const;
export const THEMES = ["light", "dark", "calm"] as const;
const CONTRASTS = ["normal", "more"] as const;
export const TEXT_SIZES = ["1", "2", "3", "4", "5"] as const;

export type Language = (typeof LANGUAGES)[number];

export type Theme = (typeof THEMES)[number];

export interface Preferences {
  theme: Theme;
  contrast: (typeof CONTRASTS)[number];
  textSize: (typeof TEXT_SIZES)[number];
}

const STORAGE_KEYS = {
  language: "abilityHireLang",
  theme: "abilityHireMode",
  contrast: "abilityHireContrast",
  textSize: "abilityHireTextSize",
};
const DEFAULT_TEXT_SIZE = "2";

function store(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    return;
  }
}

function oneOf<Value extends string>(values: readonly Value[], value: string | undefined, fallback: Value) {
  return values.find((candidate) => candidate === value) ?? fallback;
}

export function readPreferences(): Preferences {
  const { theme, contrast, textSize } = document.documentElement.dataset;
  return {
    theme: oneOf(THEMES, theme, "light"),
    contrast: oneOf(CONTRASTS, contrast, "normal"),
    textSize: oneOf(TEXT_SIZES, textSize, DEFAULT_TEXT_SIZE),
  };
}

export function applyPreference<Name extends keyof Preferences>(name: Name, value: Preferences[Name]) {
  document.documentElement.dataset[name] = value;
  store(STORAGE_KEYS[name], value);
}

export function readLanguage(): Language {
  return oneOf(LANGUAGES, document.documentElement.lang, "en");
}

export function applyLanguage(language: Language) {
  document.documentElement.lang = language;
  document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
  store(STORAGE_KEYS.language, language);
}
