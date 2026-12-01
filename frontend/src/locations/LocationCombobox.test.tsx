import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { mockServer } from "../test/openApp";
import { accessibilityProblems, renderWithApp } from "../test/renderWithApp";
import { ANYWHERE, choiceOf, keyOf, simplifyName } from "./locationChoice";
import { LocationCombobox } from "./LocationCombobox";

const place = (value: string, name_ar: string) => ({ value, name_en: value, name_ar });
const GOVERNORATES = [
  { ...place("Irbid", "إربد"), cities: [place("Irbid", "إربد"), place("Ramtha", "الرمثا")] },
  { ...place("Balqa", "البلقاء"), cities: [place("Al-Salt", "السلط")] },
];

beforeEach(() => {
  mockServer({ "/api/locations": [200, { governorates: GOVERNORATES }] });
});

async function openList(language: "en" | "ar" = "en") {
  const onChange = vi.fn();
  renderWithApp(<LocationCombobox label="City" hasGovernorates value={ANYWHERE} onChange={onChange} />, {
    language,
  });
  const input = await screen.findByRole("combobox");
  await userEvent.click(input);
  return { input, onChange };
}

const optionNames = () => screen.getAllByRole("option").map((option) => option.textContent);

describe("LocationCombobox", () => {
  it("groups cities by governorate and opens from its button", async () => {
    await openList();
    expect(screen.queryByRole("listbox")).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: /Show options/ }));
    expect(screen.getAllByRole("group").length).toBe(2);
    expect(optionNames()).toEqual([
      "All of Irbid governorate",
      "Irbid",
      "Ramtha",
      "All of Balqa governorate",
      "Al-Salt",
    ]);
  });

  it.each([
    ["en", "ramt", ["Ramtha"]],
    ["en", "الرمثا", ["Ramtha"]],
    ["en", "رمثا", ["Ramtha"]],
    ["ar", "Ramtha", ["الرمثا"]],
    ["ar", "الرمثا", ["الرمثا"]],
    ["en", "salt", ["Al-Salt"]],
    ["en", "اربد", ["All of Irbid governorate", "Irbid", "Ramtha"]],
  ] as const)("in %s, typing %s finds %j", async (language, typed, expected) => {
    const { input } = await openList(language);
    await userEvent.type(input, typed);
    expect(optionNames()).toEqual(expected);
  });

  it("chooses a city and a governorate with the keyboard", async () => {
    const { input, onChange } = await openList();
    await userEvent.type(input, "ramtha");
    await userEvent.keyboard("{ArrowDown}{Enter}");
    expect(onChange).toHaveBeenLastCalledWith({ city: "Ramtha", governorate: "" });
    await userEvent.clear(input);
    await userEvent.type(input, "balqa");
    await userEvent.keyboard("{ArrowDown}{Enter}");
    expect(onChange).toHaveBeenLastCalledWith({ city: "", governorate: "Balqa" });
  });

  it("can be emptied", async () => {
    const onChange = vi.fn();
    renderWithApp(
      <LocationCombobox label="City" value={{ city: "Ramtha", governorate: "" }} onChange={onChange} />,
    );
    const input = await screen.findByRole("combobox");
    expect((input as HTMLInputElement).value).toBe("Ramtha");
    await userEvent.clear(input);
    expect(onChange).toHaveBeenLastCalledWith(ANYWHERE);
    expect(await accessibilityProblems()).toEqual([]);
  });

  it.each([ANYWHERE, { city: "Ramtha", governorate: "" }, { city: "", governorate: "Irbid" }])(
    "keeps %j",
    (choice) => {
      expect(choiceOf(keyOf(choice))).toEqual(choice);
    },
  );

  it("ignores articles, marks and letter forms", () => {
    expect(simplifyName("عمّان")).toBe(simplifyName("عمان"));
    expect(simplifyName("Al-Salt")).toBe("salt");
    expect(simplifyName("Ma'an")).toBe("maan");
  });
});
