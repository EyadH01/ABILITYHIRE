import { useId } from "react";
import { FieldError, RequirementNote, type FieldTexts } from "./FormField";

interface RadioOption<Value extends string> {
  value: Value;
  label: string;
  hint?: string;
}

interface RadioGroupProps<Value extends string> extends FieldTexts {
  name: string;
  options: RadioOption<Value>[];
  value: Value | null;
  onChange: (value: Value) => void;
}

export function RadioGroup<Value extends string>({
  label,
  hint,
  error,
  isRequired,
  name,
  options,
  value,
  onChange,
}: RadioGroupProps<Value>) {
  const id = useId();
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ");
  return (
    <fieldset aria-describedby={describedBy || undefined}>
      <legend className="mb-2 font-semibold">
        {label}
        <RequirementNote isRequired={isRequired} />
      </legend>
      {hint && (
        <p id={`${id}-hint`} className="mb-2 text-text-muted">
          {hint}
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        {options.map((option) => (
          <label
            key={option.value}
            className="flex min-h-12 grow basis-40 items-center gap-3 rounded-slab border-2 border-border bg-surface-raised px-4 py-2 has-checked:border-brand has-checked:bg-surface"
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              required={isRequired}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="size-6 shrink-0 accent-brand"
            />
            <span>
              <span className="block">{option.label}</span>
              {option.hint && <span className="block text-text-muted">{option.hint}</span>}
            </span>
          </label>
        ))}
      </div>
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </fieldset>
  );
}
