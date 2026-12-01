import { ChevronDown } from "lucide-react";
import type { SelectHTMLAttributes } from "react";
import { classNames } from "./classNames";
import { CONTROL_STYLES, FormField, type FieldTexts } from "./FormField";
import type { Option } from "./option";

type SelectProps = FieldTexts & { options: Option[] } & Omit<
    SelectHTMLAttributes<HTMLSelectElement>,
    "className" | "required" | "children"
  >;

export function Select({ label, hint, error, isRequired, id, options, ...select }: SelectProps) {
  return (
    <FormField id={id} label={label} hint={hint} error={error} isRequired={isRequired}>
      {(control) => (
        <span className="relative block">
          <select {...select} {...control} className={classNames(CONTROL_STYLES, "appearance-none pe-12")}>
            {options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <ChevronDown aria-hidden className="pointer-events-none absolute inset-y-0 end-4 my-auto size-5" />
        </span>
      )}
    </FormField>
  );
}
