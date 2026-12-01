import { useTranslation } from "react-i18next";
import { NavLink } from "react-router";
import type { Role } from "../api/auth";
import { navigationFor } from "../navigation";
import { prefetchPage } from "../pageModules";

export function Sidebar({ role }: { role: Role }) {
  const { t } = useTranslation();
  return (
    <nav
      aria-label={t("navigation.main")}
      className="sticky top-[calc(4.0625rem+env(safe-area-inset-top))] hidden max-h-[calc(100dvh-4.0625rem)] w-64 shrink-0 self-start overflow-y-auto py-6 ps-4 lg:block"
    >
      <ul className="grid gap-1">
        {navigationFor(role).map(({ to, label, icon: Icon }) => (
          <li key={to}>
            <NavLink
              to={to}
              onMouseEnter={() => prefetchPage(to)}
              onFocus={() => prefetchPage(to)}
              className="flex min-h-12 items-center gap-3 rounded-slab px-4 text-text no-underline hover:bg-surface aria-[current=page]:bg-brand aria-[current=page]:font-semibold aria-[current=page]:text-on-brand"
            >
              <Icon aria-hidden className="size-5 shrink-0" />
              {t(label)}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
