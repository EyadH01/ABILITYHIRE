import { Suspense } from "react";
import { useTranslation } from "react-i18next";
import { Outlet } from "react-router";
import { Skeleton } from "../components/Skeleton";
import { BottomTabs } from "./BottomTabs";
import { Footer } from "./Footer";
import { Header } from "./Header";
import { OfflineNotice } from "./OfflineNotice";
import { Page } from "./Page";
import { RouteAnnouncer } from "./RouteAnnouncer";
import { ServerMessages } from "./ServerMessages";
import { Sidebar } from "./Sidebar";
import { useShellRole } from "./useShellRole";

export function Layout() {
  const { t } = useTranslation();
  const role = useShellRole();
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="absolute start-4 top-4 z-50 -translate-y-40 rounded-slab bg-brand px-5 py-3 font-semibold text-on-brand focus:translate-y-0"
      >
        {t("navigation.skipToContent")}
      </a>
      <Header role={role} />
      <OfflineNotice />
      <div className="flex grow">
        {role && <Sidebar role={role} />}
        <main id="main" tabIndex={-1} className="min-w-0 grow outline-none">
          <Suspense
            fallback={
              <Page>
                <Skeleton lines={6} />
              </Page>
            }
          >
            <Outlet />
          </Suspense>
        </main>
      </div>
      <Footer />
      <BottomTabs role={role} />
      <RouteAnnouncer />
      <ServerMessages />
    </div>
  );
}
