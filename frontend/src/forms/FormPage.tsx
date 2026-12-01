import type { FormEvent, ReactNode } from "react";
import { Button } from "../components/Button";
import { ErrorSummary } from "../components/ErrorSummary";
import { usePageTitle } from "../layout/usePageTitle";
import { FormAlert } from "./FormAlert";

interface FormPageProps {
  title: string;
  introduction?: string;
  submitLabel: string;
  isSubmitting: boolean;
  formError: string | null;
  problems: { fieldId: string; message: string }[];
  onSubmit: () => void;
  children: ReactNode;
  footer?: ReactNode;
}

export function FormPage({
  title,
  introduction,
  submitLabel,
  isSubmitting,
  formError,
  problems,
  onSubmit,
  children,
  footer,
}: FormPageProps) {
  usePageTitle(title);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!isSubmitting) onSubmit();
  };
  return (
    <div className="page-width py-8 sm:py-12">
      <div className="mx-auto grid max-w-xl gap-6 rounded-panel border border-border-subtle bg-surface-raised p-5 more-contrast:border-2 sm:p-8">
        <div>
          <h1 tabIndex={-1} className="text-title">
            {title}
          </h1>
          {introduction && <p className="mt-2">{introduction}</p>}
        </div>
        <FormAlert message={formError} />
        <ErrorSummary problems={problems} />
        <form noValidate onSubmit={submit} className="grid gap-6">
          {children}
          <Button type="submit" isFullWidth isLoading={isSubmitting}>
            {submitLabel}
          </Button>
        </form>
        {footer}
      </div>
    </div>
  );
}
