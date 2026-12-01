import {
  Bell,
  Bookmark,
  Bot,
  BriefcaseBusiness,
  ClipboardList,
  House,
  LayoutDashboard,
  Map,
  SquarePen,
  UserRound,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { Role } from "./api/auth";

type NavigationLabel =
  | "home"
  | "dashboard"
  | "findJobs"
  | "applications"
  | "saved"
  | "postJob"
  | "myJobs"
  | "applicants"
  | "map"
  | "assistant"
  | "notifications"
  | "account";

interface NavigationItem {
  to: string;
  label: `navigation.${NavigationLabel}`;
  icon: LucideIcon;
  isTab: boolean;
}

const HOME: NavigationItem = { to: "/", label: "navigation.home", icon: House, isTab: true };
const DASHBOARD: NavigationItem = {
  to: "/dashboard",
  label: "navigation.dashboard",
  icon: LayoutDashboard,
  isTab: true,
};
const FIND_JOBS: NavigationItem = {
  to: "/jobs",
  label: "navigation.findJobs",
  icon: BriefcaseBusiness,
  isTab: true,
};
const SHARED: NavigationItem[] = [
  { to: "/map", label: "navigation.map", icon: Map, isTab: true },
  { to: "/assistant", label: "navigation.assistant", icon: Bot, isTab: true },
];
const PERSONAL: NavigationItem[] = [
  { to: "/notifications", label: "navigation.notifications", icon: Bell, isTab: false },
  { to: "/account", label: "navigation.account", icon: UserRound, isTab: true },
];

const VISITOR_NAVIGATION: NavigationItem[] = [
  HOME,
  FIND_JOBS,
  ...SHARED,
  { to: "/account", label: "navigation.account", icon: UserRound, isTab: true },
];

const ROLE_NAVIGATION: Record<Role, NavigationItem[]> = {
  seeker: [
    DASHBOARD,
    FIND_JOBS,
    { to: "/applications", label: "navigation.applications", icon: ClipboardList, isTab: false },
    { to: "/saved", label: "navigation.saved", icon: Bookmark, isTab: false },
    ...SHARED,
    ...PERSONAL,
  ],
  publisher: [
    DASHBOARD,
    { to: "/post-job", label: "navigation.postJob", icon: SquarePen, isTab: false },
    { to: "/my-jobs", label: "navigation.myJobs", icon: BriefcaseBusiness, isTab: true },
    { to: "/applicants", label: "navigation.applicants", icon: Users, isTab: false },
    ...SHARED,
    ...PERSONAL,
  ],
};

export function navigationFor(role: Role | null) {
  return role ? ROLE_NAVIGATION[role] : VISITOR_NAVIGATION;
}
