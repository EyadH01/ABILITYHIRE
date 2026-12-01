import type { InputHTMLAttributes } from "react";
import { CONTROL_STYLES, FormField, type FieldTexts } from "./FormField";

type TextFieldProps = FieldTexts & Omit<InputHTMLAttributes<HTMLInputElement>, "className" | "required">;

export function TextField({ label, hint, error, isRequired, id, ...input }: TextFieldProps) {
  return (
    <FormField id={id} label={label} hint={hint} error={error} isRequired={isRequired}>
      {(control) => <input type="text" {...input} {...control} className={CONTROL_STYLES} />}
    </FormField>
  );
}
