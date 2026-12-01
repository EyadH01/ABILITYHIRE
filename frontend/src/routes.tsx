import { lazy } from "react";
import type { RouteObject } from "react-router";
import { Layout } from "./layout/Layout";
import { CrashPage } from "./pages/CrashPage";
import { HomePage } from "./pages/HomePage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { PlaceholderPage } from "./pages/PlaceholderPage";

const ContactDetailsPage = lazy(() =>
  import("./pages/account/ContactDetailsPage").then((module) => ({ default: module.ContactDetailsPage })),
);
const ForgotPasswordPage = lazy(() =>
  import("./pages/account/ForgotPasswordPage").then((module) => ({ default: module.ForgotPasswordPage })),
);
const SignInPage = lazy(() =>
  import("./pages/account/SignInPage").then((module) => ({ default: module.SignInPage })),
);
const SignUpPage = lazy(() =>
  import("./pages/account/SignUpPage").then((module) => ({ default: module.SignUpPage })),
);
const VerifyCodePage = lazy(() =>
  import("./pages/account/VerifyCodePage").then((module) => ({ default: module.VerifyCodePage })),
);
const JobsPage = lazy(() => import("./pages/jobs/JobsPage").then((module) => ({ default: module.JobsPage })));
const NewPasswordAfterCodePage = lazy(() =>
  import("./pages/account/NewPasswordPage").then((module) => ({ default: module.NewPasswordAfterCodePage })),
);
const NewPasswordFromLinkPage = lazy(() =>
  import("./pages/account/NewPasswordPage").then((module) => ({ default: module.NewPasswordFromLinkPage })),
);
const DesignPage = import.meta.env.DEV ? lazy(() => import("./design/DesignPage")) : null;

const designRoutes: RouteObject[] = DesignPage ? [{ path: "design", element: <DesignPage /> }] : [];

export const routes: RouteObject[] = [
  {
    element: <Layout />,
    errorElement: <CrashPage />,
    children: [
      { index: true, element: <HomePage /> },
      { path: "jobs", element: <JobsPage /> },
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
