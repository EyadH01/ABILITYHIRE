import { Bot, BriefcaseBusiness, House, Map, UserRound, type LucideIcon } from "lucide-react";

interface NavigationItem {
  to: string;
  label:
    "navigation.home" | "navigation.jobs" | "navigation.map" | "navigation.assistant" | "navigation.account";
  icon: LucideIcon;
}

export const NAVIGATION: NavigationItem[] = [
  { to: "/", label: "navigation.home", icon: House },
  { to: "/jobs", label: "navigation.jobs", icon: BriefcaseBusiness },
  { to: "/map", label: "navigation.map", icon: Map },
  { to: "/assistant", label: "navigation.assistant", icon: Bot },
  { to: "/account", label: "navigation.account", icon: UserRound },
];
