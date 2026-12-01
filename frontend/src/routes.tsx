import { lazy } from "react";
import type { RouteObject } from "react-router";
import { Layout } from "./layout/Layout";
import { ContactDetailsPage } from "./pages/account/ContactDetailsPage";
import { ForgotPasswordPage } from "./pages/account/ForgotPasswordPage";
import { NewPasswordAfterCodePage, NewPasswordFromLinkPage } from "./pages/account/NewPasswordPage";
import { SignInPage } from "./pages/account/SignInPage";
import { SignUpPage } from "./pages/account/SignUpPage";
import { VerifyCodePage } from "./pages/account/VerifyCodePage";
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
      { path: "login", element: <SignInPage /> },
      { path: "signup", element: <SignUpPage /> },
      { path: "seekerinfo", element: <ContactDetailsPage accountType="seeker" /> },
      { path: "publisherinfo", element: <ContactDetailsPage accountType="publisher" /> },
      { path: "forgot-password", element: <ForgotPasswordPage /> },
      { path: "forget_password", element: <ForgotPasswordPage /> },
      { path: "verify", element: <VerifyCodePage /> },
      { path: "reset-password-otp", element: <NewPasswordAfterCodePage /> },
      { path: "reset_password/:token", element: <NewPasswordFromLinkPage /> },
      ...designRoutes,
      { path: "*", element: <NotFoundPage /> },
    ],
  },
];
