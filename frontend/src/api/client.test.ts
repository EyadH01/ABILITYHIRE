import { beforeEach, describe, expect, it, vi } from "vitest";
import { platform } from "../platform";
import { getCurrentUser, logIn, logOut } from "./auth";
import { ApiError, clearTokens, request } from "./client";

const USER = { id: 1, role: "seeker", first_name: "Sara" };
const fetchMock = vi.fn<typeof fetch>();

function reply(status: number, body?: unknown) {
  fetchMock.mockResolvedValueOnce(new Response(body === undefined ? null : JSON.stringify(body), { status }));
}

function sent(call: number) {
  const [url, init] = fetchMock.mock.calls[call] ?? [];
  const headers = init?.headers as Headers;
  return { url, init, headers, body: typeof init?.body === "string" ? JSON.parse(init.body) : undefined };
}

beforeEach(async () => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  platform.isNative = false;
  await clearTokens();
});

describe("request", () => {
  it("sends JSON with the session cookie on the web", async () => {
    reply(200, { ok: true });
    await expect(request("/api/x", { method: "POST", body: { a: 1 } })).resolves.toEqual({ ok: true });
    expect(sent(0).init?.credentials).toBe("same-origin");
    expect(sent(0).headers.get("X-AbilityHire-Client")).toBe("web");
    expect(sent(0).headers.get("Authorization")).toBeNull();
    expect(sent(0).body).toEqual({ a: 1 });
  });

  it("lets the browser set the type of form data", async () => {
    reply(204);
    await request("/api/x", { method: "POST", body: new FormData() });
    expect(sent(0).headers.get("Content-Type")).toBeNull();
  });

  it.each([
    [{ error: { code: "taken", message: "Taken" } }, "taken", "Taken"],
    [{ error: "Old style" }, "error", "Old style"],
  ])("turns an error reply into an ApiError", async (body, code, message) => {
    reply(400, body);
    const error = await request("/api/x").catch((reason) => reason);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 400, code, message });
  });

  it("survives an error without JSON", async () => {
    fetchMock.mockResolvedValueOnce(new Response("<html>", { status: 502 }));
    await expect(request("/api/x")).rejects.toMatchObject({ status: 502, code: "error" });
  });

  it("refreshes once and repeats the request", async () => {
    reply(401);
    reply(200, {});
    reply(200, { ok: true });
    await expect(request("/api/x")).resolves.toEqual({ ok: true });
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual(["/api/x", "/api/auth/refresh", "/api/x"]);
  });

  it("shares one refresh between requests sent together", async () => {
    let refreshes = 0;
    const isRefreshed: Record<string, boolean> = {};
    fetchMock.mockImplementation(async (url) => {
      const path = String(url);
      if (path === "/api/auth/refresh") {
        refreshes += 1;
        return new Response("{}", { status: 200 });
      }
      const status = isRefreshed[path] ? 200 : 401;
      isRefreshed[path] = true;
      return new Response("{}", { status });
    });
    await Promise.all([request("/api/a"), request("/api/b")]);
    expect(refreshes).toBe(1);
  });

  it("reports the first error when the refresh fails", async () => {
    reply(401, { error: { code: "signed_out", message: "Sign in" } });
    reply(401);
    await expect(request("/api/x")).rejects.toMatchObject({ code: "signed_out" });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("never refreshes after a wrong password", async () => {
    reply(401, { error: { code: "invalid_credentials", message: "Wrong" } });
    await expect(logIn("a", "b")).rejects.toMatchObject({ code: "invalid_credentials" });
    expect(fetchMock).toHaveBeenCalledOnce();
  });
});

describe("native app", () => {
  beforeEach(() => {
    platform.isNative = true;
  });

  it("keeps tokens in secure storage and sends the access token without cookies", async () => {
    reply(200, { user: USER, access_token: "access", refresh_token: "refresh" });
    await logIn("a", "b");
    expect(await platform.secureStorage.get("refreshToken")).toBe("refresh");
    reply(200, {});
    await request("/api/x");
    expect(sent(1).headers.get("Authorization")).toBe("Bearer access");
    expect(sent(1).init?.credentials).toBe("omit");
  });

  it("sends and replaces the refresh token", async () => {
    reply(200, { user: USER, access_token: "old", refresh_token: "first" });
    await logIn("a", "b");
    reply(401);
    reply(200, { access_token: "new", refresh_token: "second" });
    reply(200, {});
    await request("/api/x");
    expect(sent(2).body).toEqual({ refresh_token: "first" });
    expect(sent(3).headers.get("Authorization")).toBe("Bearer new");
    expect(await platform.secureStorage.get("refreshToken")).toBe("second");
  });

  it("forgets the tokens when they are rejected or after signing out", async () => {
    reply(200, { user: USER, access_token: "access", refresh_token: "refresh" });
    await logIn("a", "b");
    reply(401);
    reply(401);
    await request("/api/x").catch(() => undefined);
    expect(await platform.secureStorage.get("refreshToken")).toBeNull();
    reply(200, { user: USER, access_token: "access", refresh_token: "refresh" });
    await logIn("a", "b");
    reply(204);
    await logOut();
    expect(await platform.secureStorage.get("refreshToken")).toBeNull();
  });
});

describe("getCurrentUser", () => {
  it("returns the signed-in user", async () => {
    reply(200, { user: USER, can_restore: true });
    await expect(getCurrentUser()).resolves.toEqual(USER);
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it("restores the session when the browser has a refresh cookie", async () => {
    reply(200, { user: null, can_restore: true });
    reply(200, {});
    reply(200, { user: USER, can_restore: true });
    await expect(getCurrentUser()).resolves.toEqual(USER);
  });

  it("restores the session with the token of the native app", async () => {
    platform.isNative = true;
    await platform.secureStorage.set("refreshToken", "stored");
    reply(200, { user: null, can_restore: false });
    reply(200, { access_token: "new", refresh_token: "next" });
    reply(200, { user: USER, can_restore: false });
    await expect(getCurrentUser()).resolves.toEqual(USER);
    expect(sent(1).body).toEqual({ refresh_token: "stored" });
  });

  it("returns null when the session cannot be restored", async () => {
    reply(200, { user: null, can_restore: true });
    reply(401);
    await expect(getCurrentUser()).resolves.toBeNull();
  });

  it("sends nothing more for visitors who never signed in", async () => {
    reply(200, { user: null, can_restore: false });
    await expect(getCurrentUser()).resolves.toBeNull();
    expect(fetchMock).toHaveBeenCalledOnce();
  });
});
