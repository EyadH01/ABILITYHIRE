import { useTranslation } from "react-i18next";
import { NavLink } from "react-router";
import type { Role } from "../api/auth";
import { navigationFor } from "../navigation";
import { prefetchPage } from "../pageModules";
import { platform } from "../platform";

export function BottomTabs({ role }: { role: Role | null }) {
  const { t } = useTranslation();
  return (
    <nav
      aria-label={t("navigation.main")}
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border-subtle more-contrast:border-t-2 bg-page ps-[env(safe-area-inset-left)] pe-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <ul className="grid grid-cols-5">
        {navigationFor(role)
          .filter(({ isTab }) => isTab)
          .map(({ to, label, icon: Icon }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={to === "/"}
                onClick={platform.haptics.tap}
                onFocus={() => prefetchPage(to)}
                className="group flex min-h-16 flex-col items-center justify-center gap-0.5 px-0.5 py-1 text-center text-text no-underline"
              >
                <span className="flex w-full max-w-14 justify-center rounded-bar py-1 group-aria-[current=page]:bg-brand group-aria-[current=page]:text-on-brand">
                  <Icon aria-hidden className="size-6" />
                </span>
                <span className="max-w-full text-xs [overflow-wrap:anywhere] group-aria-[current=page]:font-bold">
                  {t(label === "navigation.account" ? "navigation.accountTab" : label)}
                </span>
              </NavLink>
            </li>
          ))}
      </ul>
    </nav>
  );
}
