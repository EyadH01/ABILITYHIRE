import { Accessibility, Bell, Menu } from "lucide-react";
import { lazy, Suspense, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, NavLink } from "react-router";
import { useCurrentUser, useUnreadCount } from "../api/queries";
import { Logo } from "../brand/Logo";
import { classNames } from "../components/classNames";
import { IconButton } from "../components/IconButton";
import { SidePanel } from "../components/SidePanel";
import type { Role } from "../api/auth";
import { navigationFor } from "../navigation";
import { prefetchPage } from "../pageModules";
import { AccountLinks } from "./AccountLinks";
import { LanguageSwitch } from "./LanguageSwitch";
import { ThemeMenu } from "./ThemeMenu";

const PreferencesPanel = lazy(() =>
  import("./PreferencesPanel").then((module) => ({ default: module.PreferencesPanel })),
);

const MENU_LINK = "flex min-h-12 items-center rounded-slab px-3 text-text no-underline hover:bg-surface";

function NotificationsLink() {
  const { t } = useTranslation();
  const { data: user } = useCurrentUser();
  const { data: unread = 0 } = useUnreadCount(Boolean(user));
  if (!user) return null;
  return (
    <Link
      to="/notifications"
      className="relative inline-grid size-12 place-items-center rounded-bar text-text hover:bg-surface"
    >
      <Bell aria-hidden className="size-6" />
      <span className="sr-only">
        {t("navigation.notifications")}, {t("navigation.unread", { count: unread })}
      </span>
      {unread > 0 && (
        <span
          aria-hidden
          className="absolute end-0.5 top-0.5 min-w-6 rounded-bar bg-guide px-1 text-center text-sm font-bold text-on-guide"
        >
          {unread}
        </span>
      )}
    </Link>
  );
}

function MobileMenu({ role }: { role: Role | null }) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  return (
    <div className="lg:hidden">
      <IconButton
        label={t("navigation.openMenu")}
        onPress={() => setIsOpen(true)}
        icon={<Menu aria-hidden className="size-6" />}
      />
      <SidePanel title={t("navigation.menu")} isOpen={isOpen} onOpenChange={setIsOpen}>
        <div className="grid justify-items-start gap-3">
          <nav aria-label={t("navigation.menu")} className="w-full">
            <ul>
              {navigationFor(role)
                .filter(({ isTab }) => !isTab)
                .map(({ to, label, icon: Icon }) => (
                  <li key={to}>
                    <Link to={to} onClick={() => setIsOpen(false)} className={MENU_LINK}>
                      <Icon aria-hidden className="me-3 size-5" />
                      {t(label)}
                    </Link>
                  </li>
                ))}
            </ul>
          </nav>
          <a href="/about" className={MENU_LINK}>
            {t("navigation.about")}
          </a>
          <a href="/help" className={MENU_LINK}>
            {t("navigation.help")}
          </a>
          <div className="flex items-center gap-2">
            <LanguageSwitch />
            <ThemeMenu />
          </div>
          <AccountLinks />
        </div>
      </SidePanel>
    </div>
  );
}

export function Header({ role }: { role: Role | null }) {
  const { t } = useTranslation();
  const [isPreferencesOpen, setIsPreferencesOpen] = useState(false);
  return (
    <header className="@container/header sticky top-0 z-30 border-b border-border-subtle more-contrast:border-b-2 bg-page pt-[env(safe-area-inset-top)]">
      <div className={classNames("flex min-h-16 items-center gap-2 lg:gap-4", role ? "px-4" : "page-width")}>
        <Link
          to="/"
          className={classNames(
            "me-auto inline-flex min-h-12 items-center text-text no-underline",
            role === null && "lg:me-0",
          )}
        >
          <Logo name={t("app.name")} />
        </Link>
        {role === null && (
          <nav aria-label={t("navigation.main")} className="me-auto hidden lg:block">
            <ul className="flex">
              {navigationFor(null).map(({ to, label }) => (
                <li key={to}>
                  <NavLink
                    to={to}
                    end={to === "/"}
                    onMouseEnter={() => prefetchPage(to)}
                    onFocus={() => prefetchPage(to)}
                    className="flex min-h-16 items-center border-y-4 border-transparent px-3 font-medium text-text no-underline hover:bg-surface aria-[current=page]:border-b-brand"
                  >
                    {t(label)}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        )}
        <div className="hidden items-center lg:flex">
          <LanguageSwitch />
          <ThemeMenu />
        </div>
        <IconButton
          label={t("preferences.open")}
          onPress={() => setIsPreferencesOpen(true)}
          icon={<Accessibility aria-hidden className="size-6" />}
        />
        <NotificationsLink />
        <div className="hidden lg:block">
          <AccountLinks />
        </div>
        <MobileMenu role={role} />
      </div>
      <Suspense fallback={null}>
        {isPreferencesOpen && <PreferencesPanel isOpen onOpenChange={setIsPreferencesOpen} />}
      </Suspense>
    </header>
  );
}
