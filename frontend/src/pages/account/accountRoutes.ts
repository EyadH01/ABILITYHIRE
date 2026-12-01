import type { Role } from "../../api/auth";

const DASHBOARDS: Record<Role, string> = { seeker: "/seekerdashboard", publisher: "/publisherdashboard" };

function safeReturnPath(value: string | null) {
  return value && /^\/(?![/\\])/.test(value) ? value : null;
}

export function destinationAfterSignIn(role: Role, returnPath: string | null) {
  return safeReturnPath(returnPath) ?? DASHBOARDS[role];
}
