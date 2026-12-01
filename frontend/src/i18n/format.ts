const LOCALES: Record<string, string> = { ar: "ar-JO-u-nu-latn", en: "en-GB" };

function locale(language: string) {
  return LOCALES[language] ?? language;
}

const CURRENCY_NAMES: Record<string, Record<string, string>> = { ar: { JOD: "دينار" } };

export function formatSalary(amount: number, currency: string, language: string) {
  const number = new Intl.NumberFormat(locale(language), { maximumFractionDigits: 2 }).format(amount);
  return `${number} ${CURRENCY_NAMES[language]?.[currency] ?? currency}`;
}

export function languageOf(text: string) {
  return /[\u0600-\u06ff]/.test(text) ? "ar" : "en";
}

export function formatDate(isoDate: string, language: string) {
  return new Intl.DateTimeFormat(locale(language), { dateStyle: "medium", timeZone: "UTC" }).format(
    new Date(isoDate),
  );
}

export function formatDistance(meters: number, language: string) {
  const isShort = meters < 1000;
  return new Intl.NumberFormat(locale(language), {
    style: "unit",
    unit: isShort ? "meter" : "kilometer",
    maximumFractionDigits: isShort ? 0 : 1,
  }).format(isShort ? meters : meters / 1000);
}
