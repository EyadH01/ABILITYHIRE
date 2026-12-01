const LOCALES: Record<string, string> = { ar: "ar-JO-u-nu-latn", en: "en-GB" };

function locale(language: string) {
  return LOCALES[language] ?? language;
}

export function formatSalary(amount: number, language: string) {
  return new Intl.NumberFormat(locale(language), {
    style: "currency",
    currency: "USD",
    currencyDisplay: "name",
    maximumFractionDigits: 0,
  }).format(amount);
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
