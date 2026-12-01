import { useEffect, useRef, type MouseEvent } from "react";
import { useTranslation } from "react-i18next";

interface FieldProblem {
  fieldId: string;
  message: string;
}

function focusField(event: MouseEvent, fieldId: string) {
  const field = document.getElementById(fieldId);
  if (!field) return;
  event.preventDefault();
  field.scrollIntoView({ block: "center" });
  field.focus({ preventScroll: true });
}

export function ErrorSummary({ problems }: { problems: FieldProblem[] }) {
  const { t } = useTranslation();
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (problems.length > 0) container.current?.focus();
  }, [problems]);

  if (problems.length === 0) return null;
  return (
    <div
      ref={container}
      role="alert"
      tabIndex={-1}
      className="rounded-slab border-2 border-danger bg-danger-surface p-4"
    >
      <h2 className="text-lg text-danger">{t("common.errorSummary", { count: problems.length })}</h2>
      <ul className="mt-2 list-disc ps-6">
        {problems.map(({ fieldId, message }) => (
          <li key={fieldId}>
            <a
              href={`#${fieldId}`}
              onClick={(event) => focusField(event, fieldId)}
              className="inline-flex min-h-12 items-center"
            >
              {message}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
