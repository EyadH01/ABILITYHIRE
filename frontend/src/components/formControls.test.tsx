import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { accessibilityProblems, renderWithApp } from "../test/renderWithApp";
import { Checkbox } from "./Checkbox";
import { Combobox } from "./Combobox";
import { ErrorSummary } from "./ErrorSummary";
import { FormField } from "./FormField";
import { RadioGroup } from "./RadioGroup";
import { Select } from "./Select";
import { Switch } from "./Switch";
import { TextArea } from "./TextArea";
import { TextField } from "./TextField";

const CITIES = [
  { value: "amman", label: "Amman" },
  { value: "irbid", label: "Irbid" },
];

describe("text controls", () => {
  it.each([
    [
      "TextField",
      <TextField key="field" label="Email" hint="Work email" error="Enter an email" isRequired />,
    ],
    ["TextArea", <TextArea key="area" label="Email" hint="Work email" error="Enter an email" isRequired />],
    [
      "Select",
      <Select
        key="select"
        label="Email"
        hint="Work email"
        error="Enter an email"
        isRequired
        options={CITIES}
      />,
    ],
  ])("%s connects its label, hint and error", async (_, control) => {
    renderWithApp(control);
    const input = screen.getByLabelText(/Email/) as HTMLInputElement;
    expect(input.required).toBe(true);
    expect(input.getAttribute("aria-invalid")).toBe("true");
    const descriptions = input
      .getAttribute("aria-describedby")
      ?.split(" ")
      .map((id) => document.getElementById(id)?.textContent);
    expect(descriptions).toEqual(["Work email", "Enter an email"]);
    expect(await accessibilityProblems()).toEqual([]);
  });

  it("marks optional fields in words, in both languages", () => {
    renderWithApp(<TextField label="Email" />);
    expect(screen.getByText(/optional/)).toBeTruthy();
    renderWithApp(<TextField label="البريد" />, { language: "ar" });
    expect(screen.getAllByText(/اختياري/).length).toBeGreaterThan(0);
  });

  it("FormField passes a stable id to its control", () => {
    renderWithApp(
      <FormField id="city" label="City">
        {(control) => <input {...control} />}
      </FormField>,
    );
    expect(screen.getByLabelText(/City/).id).toBe("city");
  });
});

describe("Combobox", () => {
  it("filters with the keyboard and reports the chosen value", async () => {
    const onChange = vi.fn();
    renderWithApp(<Combobox label="City" options={CITIES} value={null} onChange={onChange} />);
    await userEvent.type(screen.getByRole("combobox"), "irb");
    expect(screen.getAllByRole("option").map((option) => option.textContent)).toEqual(["Irbid"]);
    await userEvent.keyboard("{ArrowDown}{Enter}");
    expect(onChange).toHaveBeenCalledWith("irbid");
  });

  it("says when nothing matches", async () => {
    renderWithApp(<Combobox label="City" options={CITIES} value={null} onChange={() => undefined} />);
    await userEvent.type(screen.getByRole("combobox"), "zzz");
    expect(screen.getByText("No matching options")).toBeTruthy();
  });

  it("has no accessibility problems when closed with an error", async () => {
    renderWithApp(
      <Combobox
        label="City"
        error="Choose a city"
        options={CITIES}
        value={null}
        onChange={() => undefined}
      />,
    );
    expect(screen.getByText("Choose a city")).toBeTruthy();
    expect(await accessibilityProblems()).toEqual([]);
  });
});

describe("choices", () => {
  it("Checkbox toggles from its label and describes its error", async () => {
    renderWithApp(<Checkbox label="Remember me" hint="On this device" error="Required" />);
    const checkbox = screen.getByRole("checkbox", { name: "Remember me" }) as HTMLInputElement;
    await userEvent.click(screen.getByText("Remember me"));
    expect(checkbox.checked).toBe(true);
    expect(checkbox.getAttribute("aria-describedby")?.split(" ")).toHaveLength(2);
    expect(await accessibilityProblems()).toEqual([]);
  });

  it("RadioGroup is named by its legend and works with arrow keys", async () => {
    const onChange = vi.fn();
    renderWithApp(
      <RadioGroup
        label="Role"
        name="role"
        options={CITIES}
        value="amman"
        onChange={onChange}
        error="Choose one"
        hint="One only"
      />,
    );
    expect(screen.getByRole("group", { name: /Role/ })).toBeTruthy();
    screen.getByRole("radio", { name: "Amman" }).focus();
    await userEvent.keyboard("{ArrowDown}");
    expect(onChange).toHaveBeenCalledWith("irbid");
    expect(await accessibilityProblems()).toEqual([]);
  });

  it("Switch reports its state and toggles with Space", async () => {
    const onChange = vi.fn();
    renderWithApp(<Switch label="Notifications" hint="By email" isOn={false} onChange={onChange} />);
    const control = screen.getByRole("switch", { name: "Notifications" }) as HTMLInputElement;
    expect(control.checked).toBe(false);
    control.focus();
    await userEvent.keyboard(" ");
    expect(onChange).toHaveBeenCalledWith(true);
    expect(await accessibilityProblems()).toEqual([]);
  });
});

describe("ErrorSummary", () => {
  it("takes focus and links to each field", async () => {
    renderWithApp(
      <>
        <ErrorSummary problems={[{ fieldId: "email", message: "Enter an email" }]} />
        <TextField id="email" label="Email" />
      </>,
    );
    expect(document.activeElement).toBe(screen.getByRole("alert"));
    expect(screen.getByRole("link", { name: "Enter an email" }).getAttribute("href")).toBe("#email");
    expect(screen.getByRole("heading").textContent).toBe("Fix 1 problem to continue");
    expect(await accessibilityProblems()).toEqual([]);
  });

  it.each([
    [2, "أصلح مشكلتين للمتابعة"],
    [3, "أصلح 3 مشكلات للمتابعة"],
    [11, "أصلح 11 مشكلة للمتابعة"],
  ])("uses the Arabic plural for %i", (count, text) => {
    const problems = Array.from({ length: count }, (_, index) => ({
      fieldId: `f${index}`,
      message: `m${index}`,
    }));
    renderWithApp(<ErrorSummary problems={problems} />, { language: "ar" });
    expect(screen.getByRole("heading").textContent).toBe(text);
  });

  it("focuses the field without changing the address", async () => {
    Element.prototype.scrollIntoView = () => undefined;
    const address = window.location.href;
    renderWithApp(
      <>
        <ErrorSummary problems={[{ fieldId: "email", message: "Enter an email" }]} />
        <TextField id="email" label="Email" />
      </>,
    );
    await userEvent.click(screen.getByRole("link", { name: "Enter an email" }));
    expect(document.activeElement).toBe(screen.getByLabelText(/Email/));
    expect(window.location.href).toBe(address);
  });

  it("renders nothing without problems", () => {
    renderWithApp(<ErrorSummary problems={[]} />);
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
