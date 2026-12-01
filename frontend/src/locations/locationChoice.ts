import type { Governorate } from "../api/locations";

export interface LocationChoice {
  city: string;
  governorate: string;
}

export const ANYWHERE: LocationChoice = { city: "", governorate: "" };
const GOVERNORATE_PREFIX = "governorate:";
const ARABIC_MARKS = /[ً-ْ]/g;

export function keyOf({ city, governorate }: LocationChoice) {
  if (governorate) return GOVERNORATE_PREFIX + governorate;
  return city || null;
}

export function choiceOf(key: string | null): LocationChoice {
  if (!key) return ANYWHERE;
  if (key.startsWith(GOVERNORATE_PREFIX))
    return { city: "", governorate: key.slice(GOVERNORATE_PREFIX.length) };
  return { city: key, governorate: "" };
}

export function simplifyName(name: string) {
  return name
    .replace(ARABIC_MARKS, "")
    .toLowerCase()
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/['()]/g, "")
    .replace(/-/g, " ")
    .replace(/(^|\s)(al |ال)/g, "$1")
    .trim();
}

interface LocationOption {
  key: string;
  label: string;
  searchText: string;
}

export function locationSections(
  governorates: Governorate[],
  language: "en" | "ar",
  allLabel: ((governorate: string) => string) | null,
) {
  const label = (place: { name_en: string; name_ar: string }) =>
    language === "ar" ? place.name_ar : place.name_en;
  return governorates.map((governorate) => {
    const governorateNames = `${governorate.name_en} ${governorate.name_ar}`;
    const cities: LocationOption[] = governorate.cities.map((city) => ({
      key: city.value,
      label: label(city),
      searchText: simplifyName(`${city.name_en} ${city.name_ar} ${governorateNames}`),
    }));
    const all: LocationOption[] = allLabel
      ? [
          {
            key: GOVERNORATE_PREFIX + governorate.value,
            label: allLabel(label(governorate)),
            searchText: simplifyName(governorateNames),
          },
        ]
      : [];
    return { key: `section:${governorate.value}`, label: label(governorate), options: [...all, ...cities] };
  });
}
