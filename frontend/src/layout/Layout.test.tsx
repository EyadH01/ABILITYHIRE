import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";
import { createMemoryRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { AppProviders } from "../AppProviders";
import { i18n } from "../i18n/i18n";
import { navigationFor } from "../navigation";
import { platform } from "../platform";
import { routes } from "../routes";
import { accessibilityProblems } from "../test/renderWithApp";

const fetchMock = vi.fn<typeof fetch>();

function answer(replies: Record<string, unknown>) {
  fetchMock.mockImplementation(async (url) => {
    const body = replies[String(url)];
    return new Response(JSON.stringify(body ?? {}), { status: body === undefined ? 401 : 200 });
  });
}

async function openPage(path: string, language: "en" | "ar" = "en") {
  await i18n.changeLanguage(language);
  document.documentElement.lang = language;
  document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>,
  );
  await screen.findByRole("heading", { level: 1 });
}

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  vi.stubGlobal("scrollTo", () => undefined);
  answer({ "/api/messages": { messages: [] }, "/api/auth/me": { user: null, can_restore: false } });
  document.documentElement.removeAttribute("data-theme");
  document.documentElement.removeAttribute("data-contrast");
  document.documentElement.removeAttribute("data-text-size");
});

describe("every page", () => {
  it.each([
    ["/", "Home - AbilityHire"],
    ["/jobs", "Find jobs - AbilityHire"],
    ["/jobs/123", "Find jobs - AbilityHire"],
    ["/map?city=Irbid", "Map - AbilityHire"],
    ["/assistant", "Assistant - AbilityHire"],
    ["/account", "Sign in - AbilityHire"],
    ["/nowhere", "Page not found - AbilityHire"],
  ])("%s has its title, one h1, landmarks and no problems", async (path, title) => {
    await openPage(path);
    await waitFor(() => expect(document.title).toBe(title));
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("banner")).toBeTruthy();
    expect(screen.getByRole("main")).toBeTruthy();
    expect(screen.getByRole("contentinfo")).toBeTruthy();
    expect(await accessibilityProblems()).toEqual([]);
  });

  it("shows the home page in Arabic", async () => {
    await openPage("/", "ar");
    expect(document.title).toBe("الرئيسية - AbilityHire");
    expect(screen.getByRole("heading", { level: 1, name: "عمل يناسب طريقتك في العمل" })).toBeTruthy();
    expect(await accessibilityProblems()).toEqual([]);
  });

  it("starts with a skip link to the main content", async () => {
    await openPage("/");
    await userEvent.tab();
    expect(document.activeElement?.textContent).toBe("Skip to main content");
    expect(document.activeElement?.getAttribute("href")).toBe("#main");
    expect(screen.getByRole("main").id).toBe("main");
  });
});

describe("navigation", () => {
  it("shows the same places in the header and the bottom tabs", async () => {
    await openPage("/");
    const navigations = screen.getAllByRole("navigation", { name: "Main" });
    expect(navigations).toHaveLength(2);
    const targets = navigations.map((navigation) =>
      within(navigation)
        .getAllByRole("link")
        .map((link) => link.getAttribute("href")),
    );
    expect(targets[0]).toEqual(navigationFor(null).map(({ to }) => to));
    expect(targets[1]).toEqual(targets[0]);
  });

  it("moves focus to the new heading and announces the page", async () => {
    await openPage("/");
    const [jobs] = screen.getAllByRole("link", { name: "Find jobs" });
    if (jobs) await userEvent.click(jobs);
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole("heading", { level: 1, name: "Find a job" })),
    );
    expect(screen.getByText("Find jobs - AbilityHire")).toBeTruthy();
    expect(screen.getAllByRole("link", { name: "Find jobs", current: "page" })).toHaveLength(2);
  });

  it("announces nothing on the first page", async () => {
    await openPage("/");
    expect(screen.queryByText("Home - AbilityHire")).toBeNull();
  });
});

describe("account", () => {
  it("offers sign-in when signed out", async () => {
    await openPage("/");
    expect(await screen.findByRole("link", { name: "Sign in" })).toBeTruthy();
    expect(screen.queryByRole("link", { name: /Notifications/ })).toBeNull();
  });

  it.each([
    [0, "Notifications, 0 unread notifications"],
    [1, "Notifications, 1 unread notification"],
    [12, "Notifications, 12 unread notifications"],
  ])("says how many of %i notifications are unread", async (unread_count, name) => {
    answer({
      "/api/messages": { messages: [] },
      "/api/auth/me": { user: { id: 1, role: "seeker", first_name: "Sara" } },
      "/notifications/count": { unread_count },
    });
    await openPage("/");
    expect(await screen.findByRole("link", { name })).toBeTruthy();
  });

  it("signs out", async () => {
    answer({
      "/api/messages": { messages: [] },
      "/api/auth/me": { user: { id: 1, role: "seeker", first_name: "Sara" } },
      "/notifications/count": { unread_count: 0 },
      "/api/auth/logout": {},
    });
    await openPage("/");
    const signOut = await screen.findByRole("button", { name: "Sign out" });
    answer({
      "/api/messages": { messages: [] },
      "/api/auth/me": { user: null, can_restore: false },
      "/api/auth/logout": {},
    });
    await userEvent.click(signOut);
    expect(await screen.findByRole("link", { name: "Sign in" })).toBeTruthy();
  });
});

describe("preferences", () => {
  it("switches the whole page to Arabic and back, and remembers it", async () => {
    await openPage("/");
    await userEvent.click(screen.getByRole("button", { name: "العربية" }));
    expect(document.documentElement.lang).toBe("ar");
    expect(document.documentElement.dir).toBe("rtl");
    expect(localStorage.getItem("abilityHireLang")).toBe("ar");
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("عمل يناسب طريقتك في العمل");
    await userEvent.click(screen.getByRole("button", { name: "English" }));
    expect(document.documentElement.dir).toBe("ltr");
  });

  it.each([
    ["Dark", "dark"],
    ["Calm", "calm"],
    ["Light", "light"],
  ])("switches to the %s colors from the header", async (label, theme) => {
    document.documentElement.dataset.theme = theme === "light" ? "dark" : "light";
    await openPage("/");
    await userEvent.click(screen.getByRole("button", { name: /^Colors:/ }));
    await userEvent.click(screen.getByRole("menuitemradio", { name: label }));
    expect(document.documentElement.dataset.theme).toBe(theme);
    expect(localStorage.getItem("abilityHireMode")).toBe(theme);
    expect(screen.getByRole("button", { name: `Colors: ${label}` })).toBeTruthy();
  });

  it("marks the chosen colors in the menu and works with the keyboard", async () => {
    await openPage("/");
    screen.getByRole("button", { name: "Colors: Light" }).focus();
    await userEvent.keyboard("{Enter}");
    expect(screen.getByRole("menuitemradio", { name: "Light", checked: true })).toBeTruthy();
    expect(await accessibilityProblems()).toEqual([]);
    await userEvent.keyboard("{ArrowDown}{ArrowDown}{Enter}");
    expect(document.documentElement.dataset.theme).toBe("calm");
  });

  it("offers the calm colors in the panel, in Arabic too", async () => {
    await openPage("/", "ar");
    await userEvent.click(screen.getByRole("button", { name: "إعدادات سهولة الاستخدام" }));
    await userEvent.click(await screen.findByRole("radio", { name: /هادئة/ }));
    expect(document.documentElement.dataset.theme).toBe("calm");
    expect(await accessibilityProblems()).toEqual([]);
  });

  it("changes contrast and text size from the panel", async () => {
    await openPage("/");
    await userEvent.click(screen.getByRole("button", { name: "Accessibility settings" }));
    const panel = await screen.findByRole("dialog", { name: "Accessibility settings" });
    await userEvent.click(within(panel).getByRole("switch", { name: "High contrast" }));
    await userEvent.selectOptions(within(panel).getByRole("combobox", { name: /Text size/ }), "Largest");
    await userEvent.click(within(panel).getByRole("radio", { name: "Dark" }));
    expect({ ...document.documentElement.dataset }).toMatchObject({
      contrast: "more",
      textSize: "5",
      theme: "dark",
    });
    expect(localStorage.getItem("abilityHireContrast")).toBe("more");
    expect(localStorage.getItem("abilityHireTextSize")).toBe("5");
    expect(await accessibilityProblems()).toEqual([]);
  });

  it("keeps working when storage is blocked", async () => {
    await openPage("/");
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    await userEvent.click(screen.getByRole("button", { name: "Colors: Light" }));
    await userEvent.click(screen.getByRole("menuitemradio", { name: "Dark" }));
    expect(document.documentElement.dataset.theme).toBe("dark");
  });
});

describe("offline", () => {
  it("tells people when the connection drops and when it returns", async () => {
    const online = vi.spyOn(navigator, "onLine", "get").mockReturnValue(true);
    await openPage("/");
    expect(screen.queryByText(/You are offline/)).toBeNull();
    online.mockReturnValue(false);
    act(() => void window.dispatchEvent(new Event("offline")));
    expect(screen.getByText(/You are offline/)).toBeTruthy();
    online.mockReturnValue(true);
    act(() => void window.dispatchEvent(new Event("online")));
    expect(screen.queryByText(/You are offline/)).toBeNull();
    expect(platform.network.isOnline()).toBe(true);
  });
});
