import { lazy } from "react";
import type { RouteObject } from "react-router";
import { Layout } from "./layout/Layout";
import { CrashPage } from "./pages/CrashPage";
import { HomePage } from "./pages/HomePage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { PlaceholderPage } from "./pages/PlaceholderPage";

const DesignPage = import.meta.env.DEV ? lazy(() => import("./design/DesignPage")) : null;

const designRoutes: RouteObject[] = DesignPage ? [{ path: "design", element: <DesignPage /> }] : [];

export const routes: RouteObject[] = [
  {
    element: <Layout />,
    errorElement: <CrashPage />,
    children: [
      { index: true, element: <HomePage /> },
      { path: "jobs", element: <PlaceholderPage name="navigation.jobs" currentPage="/searchjob" /> },
      { path: "jobs/:jobId", element: <PlaceholderPage name="navigation.jobs" currentPage="/searchjob" /> },
      { path: "map", element: <PlaceholderPage name="navigation.map" currentPage="/accessibility_map_v2" /> },
      { path: "assistant", element: <PlaceholderPage name="navigation.assistant" /> },
      { path: "account", element: <PlaceholderPage name="navigation.account" currentPage="/profile" /> },
      ...designRoutes,
      { path: "*", element: <NotFoundPage /> },
    ],
  },
];
