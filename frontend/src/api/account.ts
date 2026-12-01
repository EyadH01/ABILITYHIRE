import { request, storeTokens, type TokenPair } from "./client";
import type { CurrentUser, Role } from "./auth";

export interface SignUpValues {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  repeatPassword: string;
  role: Role | null;
}

export interface NewPassword {
  password: string;
  repeatPassword: string;
}

const post = <Result>(path: string, body: unknown) => request<Result>(path, { method: "POST", body });

export function startSignUp(values: SignUpValues) {
  return post<{ signup_token: string; role: Role }>("/api/auth/signup", values);
}

export async function finishSignUp(details: FormData) {
  const session = await post<TokenPair & { user: CurrentUser }>("/api/auth/signup/details", details);
  await storeTokens(session);
  return session.user;
}

export function requestResetCode(identifier: string) {
  return post<{ reset_token: string }>("/api/auth/password-reset", { identifier });
}

export function verifyResetCode(resetToken: string, code: string) {
  return post("/api/auth/password-reset/verify", { reset_token: resetToken, code });
}

export function setPasswordWithCode(resetToken: string, passwords: NewPassword) {
  return post("/api/auth/password-reset/confirm", { reset_token: resetToken, ...passwords });
}

export function setPasswordWithLink(token: string, passwords: NewPassword) {
  return post("/api/auth/password-reset/link", { token, ...passwords });
}
