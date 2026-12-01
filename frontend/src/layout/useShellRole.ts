import { useEffect } from "react";
import type { Role } from "../api/auth";
import { useCurrentUser } from "../api/queries";

const ROLE_KEY = "abilityHireRole";
const ROLES: Role[] = ["seeker", "publisher"];

function storedRole() {
  try {
    return ROLES.find((role) => role === localStorage.getItem(ROLE_KEY)) ?? null;
  } catch {
    return null;
  }
}

function storeRole(role: Role | null) {
  try {
    if (role) localStorage.setItem(ROLE_KEY, role);
    else localStorage.removeItem(ROLE_KEY);
  } catch {
    return;
  }
}

export function useShellRole(): Role | null {
  const { data: user, isSuccess } = useCurrentUser();
  const role = user?.role ?? null;
  useEffect(() => {
    if (isSuccess) storeRole(role);
  }, [isSuccess, role]);
  return isSuccess ? role : storedRole();
}
