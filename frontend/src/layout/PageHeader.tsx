import type { ReactNode } from "react";
import { Breadcrumbs } from "../components/Breadcrumbs";
import { usePageTitle } from "./usePageTitle";

interface PageHeaderProps {
  title: string;
  description?: string;
  breadcrumbs?: { label: string; to: string }[];
  actions?: ReactNode;
}

export function PageHeader({ title, description, breadcrumbs, actions }: PageHeaderProps) {
  usePageTitle(title);
  return (
    <div className="grid gap-3">
      {breadcrumbs && <Breadcrumbs crumbs={breadcrumbs} current={title} />}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 tabIndex={-1} className="text-title">
            {title}
          </h1>
          {description && <p className="mt-2 max-w-prose">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
      </div>
    </div>
  );
}
