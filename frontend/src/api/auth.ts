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

async function readCurrentUser() {
  const { user } = await request<{ user: CurrentUser | null }>("/api/auth/me");
  return user;
}

export async function getCurrentUser() {
  const user = await readCurrentUser();
  if (user || !(await restoreSession())) return user;
  return readCurrentUser();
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
