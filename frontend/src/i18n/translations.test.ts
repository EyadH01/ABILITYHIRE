import { describe, expect, it } from "vitest";
import ar from "./ar.json";
import en from "./en.json";

const PLURAL_SUFFIX = /_(zero|one|two|few|many|other)$/;

function flatten(entries: object, prefix = ""): [string, string][] {
  return Object.entries(entries).flatMap(([key, value]) =>
    typeof value === "string"
      ? [[prefix + key, value] as [string, string]]
      : flatten(value, `${prefix}${key}.`),
  );
}

const english = flatten(en);
const arabic = flatten(ar);
const baseKeys = (entries: [string, string][]) =>
  [...new Set(entries.map(([key]) => key.replace(PLURAL_SUFFIX, "")))].sort();

describe("translations", () => {
  it("have the same keys in both languages", () => {
    expect(baseKeys(arabic)).toEqual(baseKeys(english));
  });

  it("have every Arabic plural form", () => {
    const pluralKeys = baseKeys(english.filter(([key]) => PLURAL_SUFFIX.test(key)));
    for (const key of pluralKeys) {
      const forms = arabic
        .filter(([name]) => name.startsWith(`${key}_`))
        .map(([name]) => name.split("_").pop());
      expect(forms.sort()).toEqual(["few", "many", "one", "other", "two", "zero"]);
    }
  });

  it("are never empty", () => {
    expect([...english, ...arabic].filter(([, text]) => !text.trim())).toEqual([]);
  });

  it("use Arabic letters in Arabic, except the product name", () => {
    expect(arabic.filter(([key, text]) => key !== "app.name" && !/[؀-ۿ]/.test(text))).toEqual([]);
  });

  it("use the same placeholders", () => {
    const placeholders = (text: string) => [...text.matchAll(/{{(\w+)}}/g)].map((match) => match[1]).sort();
    const arabicTexts = new Map(arabic);
    for (const [key, text] of english) {
      const translated = arabicTexts.get(key);
      if (translated && !PLURAL_SUFFIX.test(key))
        expect(placeholders(translated), key).toEqual(placeholders(text));
    }
  });
});
