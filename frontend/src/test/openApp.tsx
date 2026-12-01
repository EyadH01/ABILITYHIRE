import { render, screen } from "@testing-library/react";
import { vi } from "vitest";
import { createMemoryRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { AppProviders } from "../AppProviders";
import { i18n } from "../i18n/i18n";
import type { Language } from "../preferences/preferences";
import { routes } from "../routes";

type Reply = [status: number, body: unknown];

export const SEEKER = { id: 1, role: "seeker", first_name: "Sara" };

export function mockServer(replies: Record<string, Reply | ((path: string, init?: RequestInit) => Reply)>) {
  const defaults: typeof replies = {
    "/api/auth/me": [200, { user: null, can_restore: false }],
    "/api/messages": [200, { messages: [] }],
    "/notifications/count": [200, { unread_count: 0 }],
  };
  const known = { ...defaults, ...replies };
  const fetchMock = vi.fn<typeof fetch>(async (url, init) => {
    const path = String(url);
    const reply = known[path] ?? known[path.split("?")[0] ?? ""] ?? [404, {}];
    const [status, body] = typeof reply === "function" ? reply(path, init) : reply;
    return new Response(JSON.stringify(body), { status });
  });
  vi.stubGlobal("fetch", fetchMock);
  vi.stubGlobal("scrollTo", () => undefined);
  return {
    sentPaths: () => fetchMock.mock.calls.map(([url, init]) => `${init?.method ?? "GET"} ${String(url)}`),
  };
}

export async function openApp(
  address: string,
  { language = "en" as Language, state = undefined as unknown } = {},
) {
  await i18n.changeLanguage(language);
  document.documentElement.lang = language;
  document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
  const [pathname, search] = address.split("?");
  const router = createMemoryRouter(routes, {
    initialEntries: [{ pathname, search: search ? `?${search}` : "", state }],
  });
  render(
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>,
  );
  await screen.findByRole("heading", { level: 1 });
  return router;
}
