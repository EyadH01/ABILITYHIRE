import {
  clearTokens,
  request,
  restoreSession,
  storedRefreshToken,
  storeTokens,
  type TokenPair,
} from "./client";

export type Role = "seeker" | "publisher";

export interface CurrentUser {
  id: number;
  role: Role;
  first_name: string;
}

interface SessionResponse extends TokenPair {
  user: CurrentUser;
}

interface CurrentSession {
  user: CurrentUser | null;
  can_restore: boolean;
}

function readCurrentSession() {
  return request<CurrentSession>("/api/auth/me");
}

export async function getCurrentUser() {
  const { user, can_restore: hasRefreshCookie } = await readCurrentSession();
  const canRestore = hasRefreshCookie || (await storedRefreshToken()) !== null;
  if (user || !canRestore || !(await restoreSession())) return user;
  return (await readCurrentSession()).user;
}

export async function logIn(email: string, password: string) {
  const session = await request<SessionResponse>("/api/auth/login", {
    method: "POST",
    body: { email, password },
  });
  await storeTokens(session);
  return session.user;
}

export async function logOut() {
  await request("/api/auth/logout", { method: "POST", body: { refresh_token: await storedRefreshToken() } });
  await clearTokens();
}
