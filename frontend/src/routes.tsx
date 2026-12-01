import { lazy, type ComponentType } from "react";
import type { RouteObject } from "react-router";
import { useCurrentUser } from "./api/queries";
import { Layout } from "./layout/Layout";
import { RequireRole } from "./layout/RequireRole";
import { PAGE_MODULES } from "./pageModules";
import { CrashPage } from "./pages/CrashPage";
import { HomePage } from "./pages/HomePage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { PlaceholderPage } from "./pages/PlaceholderPage";

function lazyPage<Name extends string, Props>(
  load: () => Promise<Record<Name, ComponentType<Props>>>,
  name: Name,
) {
  return lazy(() => load().then((module) => ({ default: module[name] as ComponentType<Props> })));
}

const ApplicantsPage = lazyPage(PAGE_MODULES.applicants, "ApplicantsPage");
const ApplicationsPage = lazyPage(PAGE_MODULES.applications, "ApplicationsPage");
const ContactDetailsPage = lazyPage(PAGE_MODULES.contactDetails, "ContactDetailsPage");
const EditJobPage = lazyPage(PAGE_MODULES.editJob, "EditJobPage");
const ForgotPasswordPage = lazyPage(PAGE_MODULES.forgotPassword, "ForgotPasswordPage");
const JobDetailsPage = lazyPage(PAGE_MODULES.jobDetails, "JobDetailsPage");
const JobsPage = lazyPage(PAGE_MODULES.jobs, "JobsPage");
const MapPage = lazyPage(PAGE_MODULES.map, "MapPage");
const MyJobsPage = lazyPage(PAGE_MODULES.myJobs, "MyJobsPage");
const NewPasswordAfterCodePage = lazyPage(PAGE_MODULES.newPassword, "NewPasswordAfterCodePage");
const NewPasswordFromLinkPage = lazyPage(PAGE_MODULES.newPassword, "NewPasswordFromLinkPage");
const NotificationsPage = lazyPage(PAGE_MODULES.notifications, "NotificationsPage");
const PostJobPage = lazyPage(PAGE_MODULES.postJob, "PostJobPage");
const PublisherDashboardPage = lazyPage(PAGE_MODULES.publisherDashboard, "PublisherDashboardPage");
const SavedJobsPage = lazyPage(PAGE_MODULES.saved, "SavedJobsPage");
const SeekerDashboardPage = lazyPage(PAGE_MODULES.seekerDashboard, "SeekerDashboardPage");
const SettingsPage = lazyPage(PAGE_MODULES.settings, "SettingsPage");
const SignInPage = lazyPage(PAGE_MODULES.signIn, "SignInPage");
const SignUpPage = lazyPage(PAGE_MODULES.signUp, "SignUpPage");
const VerifyCodePage = lazyPage(PAGE_MODULES.verifyCode, "VerifyCodePage");
const DesignPage = import.meta.env.DEV ? lazy(() => import("./design/DesignPage")) : null;

function DashboardPage() {
  const { data: user } = useCurrentUser();
  return user?.role === "publisher" ? <PublisherDashboardPage /> : <SeekerDashboardPage />;
}

const designRoutes: RouteObject[] = DesignPage ? [{ path: "/design", element: <DesignPage /> }] : [];
const SEEKER = ["seeker" as const];
const PUBLISHER = ["publisher" as const];
const SIGNED_IN = [...SEEKER, ...PUBLISHER];

const pageRoutes: RouteObject[] = [
  { path: "/", element: <HomePage /> },
  { path: "/jobs", element: <JobsPage /> },
  { path: "/jobs/:jobId", element: <JobDetailsPage /> },
  { path: "/map", element: <MapPage /> },
  { path: "/assistant", element: <PlaceholderPage name="navigation.assistant" /> },
  { path: "/dashboard", element: <RequireRole roles={SIGNED_IN} children={<DashboardPage />} /> },
  { path: "/applications", element: <RequireRole roles={SEEKER} children={<ApplicationsPage />} /> },
  { path: "/saved", element: <RequireRole roles={SIGNED_IN} children={<SavedJobsPage />} /> },
  { path: "/post-job", element: <RequireRole roles={PUBLISHER} children={<PostJobPage />} /> },
  { path: "/my-jobs", element: <RequireRole roles={PUBLISHER} children={<MyJobsPage />} /> },
  { path: "/my-jobs/:jobId/edit", element: <RequireRole roles={PUBLISHER} children={<EditJobPage />} /> },
  { path: "/applicants", element: <RequireRole roles={PUBLISHER} children={<ApplicantsPage />} /> },
  { path: "/notifications", element: <RequireRole roles={SIGNED_IN} children={<NotificationsPage />} /> },
  { path: "/account", element: <RequireRole roles={SIGNED_IN} children={<SettingsPage />} /> },
  { path: "/account/:section", element: <RequireRole roles={SIGNED_IN} children={<SettingsPage />} /> },
  { path: "/login", element: <SignInPage /> },
  { path: "/signup", element: <SignUpPage /> },
  { path: "/seekerinfo", element: <ContactDetailsPage accountType="seeker" /> },
  { path: "/publisherinfo", element: <ContactDetailsPage accountType="publisher" /> },
  { path: "/forgot-password", element: <ForgotPasswordPage /> },
  { path: "/forget_password", element: <ForgotPasswordPage /> },
  { path: "/verify", element: <VerifyCodePage /> },
  { path: "/reset-password-otp", element: <NewPasswordAfterCodePage /> },
  { path: "/reset_password/:token", element: <NewPasswordFromLinkPage /> },
];

export const routes: RouteObject[] = [
  {
    element: <Layout />,
    errorElement: <CrashPage />,
    children: [...pageRoutes, ...designRoutes, { path: "*", element: <NotFoundPage /> }],
  },
];
