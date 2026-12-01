import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import type { Role } from "../api/auth";
import { i18n } from "../i18n/i18n";
import { navigationFor } from "../navigation";
import { mockServer, openApp } from "../test/openApp";
import { accessibilityProblems } from "../test/renderWithApp";

const ROLES: Role[] = ["seeker", "publisher"];

function signIn(role: Role) {
  return mockServer({
    "/api/auth/me": [200, { user: { id: 1, role, first_name: "Sara" }, can_restore: false }],
  });
}

const SEEKER_PAGES = ["/applications"];
const PUBLISHER_PAGES = ["/post-job", "/my-jobs", "/my-jobs/5/edit", "/applicants"];
const SHARED_PAGES = ["/dashboard", "/saved", "/notifications", "/account", "/account/password"];

describe("signed-in navigation", () => {
  it.each(ROLES)("shows every place of a %s in the sidebar and five in the tabs", async (role) => {
    signIn(role);
    await openApp("/");
    await waitFor(() => expect(screen.getAllByRole("navigation", { name: "Main" })).toHaveLength(2));
    const [sidebar, tabs] = screen.getAllByRole("navigation", { name: "Main" });
    const links = (navigation: HTMLElement | undefined) =>
      navigation
        ? within(navigation)
            .getAllByRole("link")
            .map((link) => link.getAttribute("href"))
        : [];
    await waitFor(() => expect(links(sidebar)).toEqual(navigationFor(role).map(({ to }) => to)));
    expect(links(tabs)).toHaveLength(5);
    expect(links(tabs)[0]).toBe("/dashboard");
    expect(await accessibilityProblems()).toEqual([]);
  });

  it.each(ROLES)("reaches every place of a %s from the tabs and the menu", async (role) => {
    signIn(role);
    await openApp("/");
    await userEvent.click(screen.getByRole("button", { name: "Open menu" }));
    const menu = screen.getByRole("dialog", { name: "Menu" });
    await waitFor(() => {
      const inMenu = within(within(menu).getByRole("navigation"))
        .getAllByRole("link")
        .map((link) => link.getAttribute("href"));
      expect(inMenu).toEqual(
        navigationFor(role)
          .filter(({ isTab }) => !isTab)
          .map(({ to }) => to),
      );
    });
  });

  it.each([null, ...ROLES])("has a label in both languages and unique addresses (%s)", (role) => {
    const items = navigationFor(role);
    expect(new Set(items.map(({ to }) => to)).size).toBe(items.length);
    for (const { label } of items) {
      for (const language of ["en", "ar"])
        expect(i18n.exists(label, { lng: language, fallbackLng: false })).toBe(true);
    }
  });

  it("remembers the role to avoid a jump on the next visit", async () => {
    signIn("publisher");
    await openApp("/");
    await waitFor(() => expect(localStorage.getItem("abilityHireRole")).toBe("publisher"));
  });
});

describe("access to pages", () => {
  it.each([...SEEKER_PAGES, ...PUBLISHER_PAGES, ...SHARED_PAGES])(
    "%s asks visitors to sign in and brings them back",
    async (path) => {
      mockServer({});
      const router = await openApp(`${path}?a=1`);
      await waitFor(() => expect(router.state.location.pathname).toBe("/login"));
      expect(new URLSearchParams(router.state.location.search).get("next")).toBe(`${path}?a=1`);
    },
  );

  it.each([
    ...PUBLISHER_PAGES.map((path) => ["seeker" as const, path, "Only employers can use this page"] as const),
    ...SEEKER_PAGES.map(
      (path) => ["publisher" as const, path, "Only job seekers can use this page"] as const,
    ),
  ])("a %s is told that %s is for the other role", async (role, path, text) => {
    signIn(role);
    await openApp(path);
    expect(await screen.findByText(text)).toBeTruthy();
    expect(screen.getByRole("link", { name: "Open your dashboard" }).getAttribute("href")).toBe("/dashboard");
  });

  it("offers to try again when the account cannot be read", async () => {
    mockServer({ "/api/auth/me": [400, {}] });
    await openApp("/dashboard");
    expect(await screen.findByRole("button", { name: "Try again" })).toBeTruthy();
  });
});
