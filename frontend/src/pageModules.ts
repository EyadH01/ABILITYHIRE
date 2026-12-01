import { matchPath } from "react-router";

export const PAGE_MODULES = {
  applicants: () => import("./pages/publisher/ApplicantsPage"),
  applications: () => import("./pages/seeker/ApplicationsPage"),
  contactDetails: () => import("./pages/account/ContactDetailsPage"),
  editJob: () => import("./pages/publisher/EditJobPage"),
  forgotPassword: () => import("./pages/account/ForgotPasswordPage"),
  jobDetails: () => import("./pages/jobs/JobDetailsPage"),
  jobs: () => import("./pages/jobs/JobsPage"),
  map: () => import("./pages/map/MapPage"),
  myJobs: () => import("./pages/publisher/MyJobsPage"),
  newPassword: () => import("./pages/account/NewPasswordPage"),
  notifications: () => import("./pages/notifications/NotificationsPage"),
  postJob: () => import("./pages/publisher/PostJobPage"),
  publisherDashboard: () => import("./pages/publisher/PublisherDashboardPage"),
  saved: () => import("./pages/seeker/SavedJobsPage"),
  seekerDashboard: () => import("./pages/seeker/SeekerDashboardPage"),
  settings: () => import("./pages/settings/SettingsPage"),
  signIn: () => import("./pages/account/SignInPage"),
  signUp: () => import("./pages/account/SignUpPage"),
  verifyCode: () => import("./pages/account/VerifyCodePage"),
};

const PREFETCH_PATTERNS: [string, (keyof typeof PAGE_MODULES)[]][] = [
  ["/dashboard", ["seekerDashboard", "publisherDashboard"]],
  ["/jobs", ["jobs"]],
  ["/jobs/:jobId", ["jobDetails"]],
  ["/applications", ["applications"]],
  ["/saved", ["saved"]],
  ["/post-job", ["postJob"]],
  ["/my-jobs", ["myJobs"]],
  ["/applicants", ["applicants"]],
  ["/map", ["map"]],
  ["/notifications", ["notifications"]],
  ["/account", ["settings"]],
  ["/login", ["signIn"]],
  ["/signup", ["signUp"]],
];

export function prefetchPage(path: string) {
  for (const [pattern, names] of PREFETCH_PATTERNS) {
    if (matchPath(pattern, path)) for (const name of names) void PAGE_MODULES[name]().catch(() => undefined);
  }
}
