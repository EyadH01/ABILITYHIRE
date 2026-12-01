import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import { readLanguage } from "../preferences/preferences";
import { ar } from "./ar";
import { en } from "./en";

void i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, ar: { translation: ar } },
  lng: readLanguage(),
  fallbackLng: "en",
  interpolation: { escapeValue: false },
});

export { i18n };
