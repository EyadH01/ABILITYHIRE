import { ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

interface Crumb {
  label: string;
  to: string;
}

export function Breadcrumbs({ crumbs, current }: { crumbs: Crumb[]; current: string }) {
  const { t } = useTranslation();
  return (
    <nav aria-label={t("common.breadcrumbs")}>
      <ol className="flex flex-wrap items-center gap-x-2">
        {crumbs.map(({ label, to }) => (
          <li key={to} className="flex items-center gap-2">
            <Link to={to} className="inline-flex min-h-12 items-center">
              {label}
            </Link>
            <ChevronRight aria-hidden className="icon-directional size-4" />
          </li>
        ))}
        <li aria-current="page" className="font-semibold">
          <bdi>{current}</bdi>
        </li>
      </ol>
    </nav>
  );
}
