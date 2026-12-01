import { Accessibility, Bell, Menu, Moon, Sun } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, NavLink } from "react-router";
import { useCurrentUser, useUnreadCount } from "../api/queries";
import { Logo } from "../brand/Logo";
import { IconButton } from "../components/IconButton";
import { SidePanel } from "../components/SidePanel";
import { NAVIGATION } from "../navigation";
import { usePreferences } from "../preferences/usePreferences";
import { AccountLinks } from "./AccountLinks";
import { LanguageSwitch } from "./LanguageSwitch";
import { PreferencesPanel } from "./PreferencesPanel";

const MENU_LINK = "flex min-h-12 items-center rounded-slab px-3 text-text no-underline hover:bg-surface";

function NotificationsLink() {
  const { t } = useTranslation();
  const { data: user } = useCurrentUser();
  const { data: unread = 0 } = useUnreadCount(Boolean(user));
  if (!user) return null;
  return (
    <a
      href="/notifications"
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
    </a>
  );
}

function ThemeButton() {
  const { t } = useTranslation();
  const { theme, setPreference } = usePreferences();
  const isDark = theme === "dark";
  const Icon = isDark ? Sun : Moon;
  return (
    <IconButton
      label={t(isDark ? "preferences.switchToLight" : "preferences.switchToDark")}
      onPress={() => setPreference("theme", isDark ? "light" : "dark")}
      icon={<Icon aria-hidden className="size-6" />}
    />
  );
}

function MobileMenu() {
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
          <a href="/about" className={MENU_LINK}>
            {t("navigation.about")}
          </a>
          <a href="/help" className={MENU_LINK}>
            {t("navigation.help")}
          </a>
          <div className="flex items-center gap-2">
            <LanguageSwitch />
            <ThemeButton />
          </div>
          <AccountLinks />
        </div>
      </SidePanel>
    </div>
  );
}

export function Header() {
  const { t } = useTranslation();
  const [isPreferencesOpen, setIsPreferencesOpen] = useState(false);
  return (
    <header className="@container/header sticky top-0 z-30 border-b-2 border-border bg-page pt-[env(safe-area-inset-top)]">
      <div className="page-width flex min-h-16 items-center gap-2 lg:gap-4">
        <Link to="/" className="me-auto inline-flex min-h-12 items-center text-text no-underline lg:me-0">
          <Logo name={t("app.name")} />
        </Link>
        <nav aria-label={t("navigation.main")} className="me-auto hidden lg:block">
          <ul className="flex">
            {NAVIGATION.map(({ to, label }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  end={to === "/"}
                  className="flex min-h-16 items-center border-y-4 border-transparent px-3 font-medium text-text no-underline hover:bg-surface aria-[current=page]:border-b-brand"
                >
                  {t(label)}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="hidden items-center lg:flex">
          <LanguageSwitch />
          <ThemeButton />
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
        <MobileMenu />
      </div>
      <PreferencesPanel isOpen={isPreferencesOpen} onOpenChange={setIsPreferencesOpen} />
    </header>
  );
}
