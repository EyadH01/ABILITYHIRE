import { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ApiError } from "../api/client";

const KNOWN_PROBLEMS = [
  "required",
  "too_long",
  "invalid",
  "weak",
  "mismatch",
  "taken",
  "not_found",
  "sms_not_available",
  "wrong_type",
  "too_large",
] as const;
const KNOWN_ERRORS = [
  "invalid_credentials",
  "signup_expired",
  "reset_expired",
  "code_expired",
  "code_incorrect",
  "too_many_attempts",
  "too_many_requests",
] as const;

export type FieldProblems = Record<string, string>;

export function useFormProblems(labels: Record<string, string>) {
  const { t } = useTranslation();
  const [problems, setProblems] = useState<FieldProblems>({});
  const [formError, setFormError] = useState<string | null>(null);

  const messageFor = useCallback(
    (field: string) => {
      const code = problems[field];
      if (!code) return undefined;
      const known = KNOWN_PROBLEMS.find((candidate) => candidate === code) ?? "invalid";
      return t(`problem.${known}`, { field: labels[field] ?? field });
    },
    [problems, labels, t],
  );

  const showError = useCallback(
    (error: unknown) => {
      const fields = error instanceof ApiError ? error.fields : undefined;
      const known = KNOWN_ERRORS.find((code) => error instanceof ApiError && code === error.code);
      setProblems(fields ?? {});
      setFormError(fields ? null : t(known ? `formError.${known}` : "formError.unexpected"));
    },
    [t],
  );

  const summary = useMemo(
    () =>
      Object.keys(problems).flatMap((field) => {
        const message = messageFor(field);
        return message ? [{ fieldId: field, message }] : [];
      }),
    [problems, messageFor],
  );

  const clear = useCallback(() => {
    setProblems({});
    setFormError(null);
  }, []);

  return { setProblems, formError, showError, messageFor, summary, clear };
}
