import { Checkbox } from "./Checkbox";

interface CheckboxGroupProps<Value extends string> {
  label: string;
  options: { value: Value; label: string }[];
  values: Value[];
  onChange: (values: Value[]) => void;
}

export function CheckboxGroup<Value extends string>({
  label,
  options,
  values,
  onChange,
}: CheckboxGroupProps<Value>) {
  return (
    <fieldset>
      <legend className="mb-1 font-semibold">{label}</legend>
      {options.map((option) => (
        <Checkbox
          key={option.value}
          label={option.label}
          checked={values.includes(option.value)}
          onChange={(event) =>
            onChange(
              event.target.checked
                ? [...values, option.value]
                : values.filter((value) => value !== option.value),
            )
          }
        />
      ))}
    </fieldset>
  );
}
