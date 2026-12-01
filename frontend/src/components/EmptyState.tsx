import type { ReactNode } from "react";

interface EmptyStateProps {
  title: string;
  text: string;
  illustration?: ReactNode;
  action?: ReactNode;
  headingLevel?: 1 | 2 | 3;
}

export function EmptyState({ title, text, illustration, action, headingLevel = 2 }: EmptyStateProps) {
  const Heading = `h${headingLevel}` as const;
  return (
    <div className="grid justify-items-start gap-4 rounded-panel bg-surface p-6 sm:p-10">
      {illustration}
      <Heading className="text-title" tabIndex={headingLevel === 1 ? -1 : undefined}>
        {title}
      </Heading>
      <p className="max-w-prose">{text}</p>
      {action}
    </div>
  );
}
