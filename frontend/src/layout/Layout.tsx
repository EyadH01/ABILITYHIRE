import { Suspense } from "react";
import { useTranslation } from "react-i18next";
import { Outlet } from "react-router";
import { Skeleton } from "../components/Skeleton";
import { BottomTabs } from "./BottomTabs";
import { Footer } from "./Footer";
import { Header } from "./Header";
import { OfflineNotice } from "./OfflineNotice";
import { RouteAnnouncer } from "./RouteAnnouncer";
import { ServerMessages } from "./ServerMessages";

export function Layout() {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="absolute start-4 top-4 z-50 -translate-y-40 rounded-slab bg-brand px-5 py-3 font-semibold text-on-brand focus:translate-y-0"
      >
        {t("navigation.skipToContent")}
      </a>
      <Header />
      <OfflineNotice />
      <main id="main" tabIndex={-1} className="grow outline-none">
        <Suspense
          fallback={
            <div className="page-width py-10">
              <Skeleton lines={5} />
            </div>
          }
        >
          <Outlet />
        </Suspense>
      </main>
      <Footer />
      <BottomTabs />
      <RouteAnnouncer />
      <ServerMessages />
    </div>
  );
}
