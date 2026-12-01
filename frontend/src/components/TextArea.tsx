import type { TextareaHTMLAttributes } from "react";
import { CONTROL_STYLES, FormField, type FieldTexts } from "./FormField";

type TextAreaProps = FieldTexts & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "className" | "required">;

export function TextArea({ label, hint, error, isRequired, id, rows = 4, ...textarea }: TextAreaProps) {
  return (
    <FormField id={id} label={label} hint={hint} error={error} isRequired={isRequired}>
      {(control) => <textarea rows={rows} {...textarea} {...control} className={CONTROL_STYLES} />}
    </FormField>
  );
}
