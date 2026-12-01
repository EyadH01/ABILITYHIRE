import { CircleAlert } from "lucide-react";
import { useId, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

export interface FieldTexts {
  label: string;
  hint?: string;
  error?: string;
  isRequired?: boolean;
}

interface FieldControlProps {
  id: string;
  "aria-describedby": string | undefined;
  "aria-invalid": true | undefined;
  required: boolean | undefined;
}

interface FormFieldProps extends FieldTexts {
  id?: string;
  children: (control: FieldControlProps) => ReactNode;
}

export const CONTROL_STYLES =
  "min-h-12 w-full rounded-slab border-2 border-border bg-surface-raised px-4 py-2 text-text aria-invalid:border-danger";

export function FieldError({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p id={id} className="mt-2 flex items-start gap-2 font-medium text-danger">
      <CircleAlert aria-hidden className="mt-1 size-5 shrink-0" />
      <span>{children}</span>
    </p>
  );
}

export function RequirementNote({ isRequired }: { isRequired?: boolean }) {
  const { t } = useTranslation();
  return (
    <span className="font-normal text-text-muted">
      {" "}
      ({t(isRequired ? "common.required" : "common.optional")})
    </span>
  );
}

export function FormField({ id, label, hint, error, isRequired, children }: FormFieldProps) {
  const generatedId = useId();
  const controlId = id ?? generatedId;
  const hintId = `${controlId}-hint`;
  const errorId = `${controlId}-error`;
  const describedBy = [hint && hintId, error && errorId].filter(Boolean).join(" ");
  return (
    <div>
      <label htmlFor={controlId} className="mb-2 block font-semibold">
        {label}
        <RequirementNote isRequired={isRequired} />
      </label>
      {hint && (
        <p id={hintId} className="mb-2 text-text-muted">
          {hint}
        </p>
      )}
      {children({
        id: controlId,
        "aria-describedby": describedBy || undefined,
        "aria-invalid": error ? true : undefined,
        required: isRequired,
      })}
      {error && <FieldError id={errorId}>{error}</FieldError>}
    </div>
  );
}
