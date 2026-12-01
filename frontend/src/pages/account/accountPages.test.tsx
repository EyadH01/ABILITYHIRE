import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createMemoryRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { AppProviders } from "../../AppProviders";
import { i18n } from "../../i18n/i18n";
import { platform } from "../../platform";
import { routes } from "../../routes";
import { accessibilityProblems } from "../../test/renderWithApp";
import { destinationAfterSignIn } from "./accountRoutes";

const USER = { id: 1, role: "seeker", first_name: "Sara" };
type Reply = [number, unknown];
const replies: Record<string, Reply> = {};
const fetchMock = vi.fn<typeof fetch>();

function fieldErrors(fields: Record<string, string>): Reply {
  return [422, { error: { code: "invalid_fields", message: "", fields } }];
}

function formError(status: number, code: string): Reply {
  return [status, { error: { code, message: "" } }];
}

function sentTo(path: string) {
  const call = fetchMock.mock.calls.findLast(([url]) => url === path);
  return call?.[1]?.body;
}

async function openPage(path: string, state?: unknown) {
  await i18n.changeLanguage("en");
  document.documentElement.lang = "en";
  const router = createMemoryRouter(routes, {
    initialEntries: [
      { pathname: path.split("?")[0], search: path.split("?")[1] && `?${path.split("?")[1]}`, state },
    ],
  });
  render(
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>,
  );
  await screen.findByRole("heading", { level: 1 });
  return router;
}

async function headingIsFocused(name: string) {
  await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("heading", { level: 1, name })));
}

beforeEach(() => {
  for (const key of Object.keys(replies)) delete replies[key];
  replies["/api/auth/me"] = [200, { user: null, can_restore: false }];
  replies["/api/messages"] = [200, { messages: [] }];
  fetchMock.mockReset();
  fetchMock.mockImplementation(async (url) => {
    const [status, body] = replies[String(url)] ?? [404, {}];
    return new Response(JSON.stringify(body), { status });
  });
  vi.stubGlobal("fetch", fetchMock);
  vi.stubGlobal("scrollTo", () => undefined);
});

describe("sign in", () => {
  it("asks for both fields before sending anything", async () => {
    await openPage("/login");
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(screen.getByRole("heading", { name: "Fix 2 problems to continue" })).toBeTruthy();
    expect(sentTo("/api/auth/login")).toBeUndefined();
    expect(await accessibilityProblems()).toEqual([]);
  });

  it("signs in and returns to the page people came from", async () => {
    replies["/api/auth/login"] = [200, { user: USER }];
    const router = await openPage("/login?next=%2Fjobs%2F5%3Fa%3D1");
    await userEvent.type(screen.getByLabelText(/^Email/), " sara@example.com ");
    await userEvent.type(screen.getByLabelText(/^Password/), "Secret1!");
    await userEvent.keyboard("{Enter}");
    await waitFor(() => expect(router.state.location.pathname).toBe("/jobs/5"));
    expect(router.state.location.search).toBe("?a=1");
    expect(JSON.parse(String(sentTo("/api/auth/login")))).toEqual({
      email: "sara@example.com",
      password: "Secret1!",
    });
    expect(await screen.findByRole("button", { name: "Sign out" })).toBeTruthy();
  });

  it.each([
    [formError(401, "invalid_credentials"), "The email or password is not correct."],
    [formError(500, "error"), "Something went wrong. Check your connection and try again."],
  ])("explains a failure", async (reply, text) => {
    replies["/api/auth/login"] = reply;
    await openPage("/login");
    await userEvent.type(screen.getByLabelText(/^Email/), "a@example.com");
    await userEvent.type(screen.getByLabelText(/^Password/), "x{Enter}");
    expect((await screen.findByText(text)).closest("[role=alert]")).toBeTruthy();
  });

  it("shows and hides the password", async () => {
    await openPage("/login");
    const input = screen.getByLabelText(/^Password/) as HTMLInputElement;
    await userEvent.click(screen.getByRole("button", { name: "Show Password" }));
    expect(input.type).toBe("text");
    await userEvent.click(screen.getByRole("button", { name: "Hide Password" }));
    expect(input.type).toBe("password");
  });

  it("shows messages from the server", async () => {
    replies["/api/messages"] = [
      200,
      {
        messages: [
          { tone: "warning", text: "Please sign in" },
          { tone: "other", text: "Note" },
        ],
      },
    ];
    await openPage("/login");
    expect(await screen.findByText("Please sign in")).toBeTruthy();
    expect(screen.getByText("Information")).toBeTruthy();
  });

  it.each([
    ["/jobs/1", "/jobs/1"],
    ["//evil.example", "/seekerdashboard"],
    ["/\\evil.example", "/seekerdashboard"],
    ["https://evil.example", "/seekerdashboard"],
    ["javascript:alert", "/seekerdashboard"],
    ["", "/seekerdashboard"],
    [null, "/seekerdashboard"],
  ])("return path %s leads to %s", (path, destination) => {
    expect(destinationAfterSignIn("seeker", path)).toBe(destination);
  });

  it("sends publishers to their dashboard", () => {
    expect(destinationAfterSignIn("publisher", null)).toBe("/publisherdashboard");
  });
});

describe("sign up", () => {
  async function fillFirstStep() {
    await userEvent.click(screen.getByRole("radio", { name: "Find a job" }));
    await userEvent.type(screen.getByLabelText(/^First name/), "Sara");
    await userEvent.type(screen.getByLabelText(/^Last name/), "Example");
    await userEvent.type(screen.getByLabelText(/^Email/), "sara@example.com");
    await userEvent.type(screen.getByLabelText(/^Password/), "Str0ng!Pass");
    await userEvent.type(screen.getByLabelText(/^Repeat the password/), "Str0ng!Pass{Enter}");
  }

  it.each([
    ["seeker", "/seekerinfo"],
    ["publisher", "/publisherinfo"],
  ])("continues to the %s details", async (role, path) => {
    replies["/api/auth/signup"] = [201, { signup_token: "token", role }];
    const router = await openPage("/signup");
    await fillFirstStep();
    await waitFor(() => expect(router.state.location.pathname).toBe(path));
    expect(JSON.parse(String(sentTo("/api/auth/signup")))).toMatchObject({
      role: "seeker",
      email: "sara@example.com",
    });
    expect(await accessibilityProblems()).toEqual([]);
  });

  it("shows each problem at its field and links to it", async () => {
    replies["/api/auth/signup"] = fieldErrors({
      email: "taken",
      role: "required",
      password: "new_server_code",
    });
    await openPage("/signup");
    await userEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(
      await screen.findByRole("link", { name: "Email: already registered. Use another one or sign in" }),
    ).toBeTruthy();
    expect(screen.getByLabelText(/^Email/).getAttribute("aria-invalid")).toBe("true");
    for (const link of screen
      .getAllByRole("link")
      .filter((item) => item.getAttribute("href")?.startsWith("#"))) {
      if (link.getAttribute("href") === "#main") continue;
      expect(document.querySelector(link.getAttribute("href") ?? "")).toBeTruthy();
    }
    expect(await accessibilityProblems()).toEqual([]);
  });

  it.each(["/seekerinfo", "/publisherinfo"])("%s without a first step goes back to it", async (path) => {
    const router = await openPage(path);
    expect(router.state.location.pathname).toBe("/signup");
  });

  it("sends the details with the document", async () => {
    replies["/api/auth/signup/details"] = fieldErrors({ phone: "taken" });
    const file = new File(["%PDF-"], "proof.pdf");
    vi.spyOn(platform.files, "pick").mockResolvedValue(file);
    await openPage("/seekerinfo", { signupToken: "token" });
    await userEvent.type(screen.getByLabelText(/^Phone number/), "0790000000");
    await userEvent.click(screen.getByRole("radio", { name: "Female" }));
    await userEvent.selectOptions(screen.getByRole("combobox"), "visual");
    await userEvent.click(screen.getByRole("button", { name: "Choose a file" }));
    expect(await screen.findByText("proof.pdf")).toBeTruthy();
    await userEvent.click(screen.getByRole("button", { name: "Create account" }));
    expect((await screen.findAllByText(/already registered/)).length).toBe(2);
    const sent = sentTo("/api/auth/signup/details") as FormData;
    expect(Object.fromEntries(sent)).toMatchObject({
      signup_token: "token",
      phone: "0790000000",
      gender: "female",
      disabilityType: "visual",
    });
    expect((sent.get("document") as File).name).toBe("proof.pdf");
    expect(await accessibilityProblems()).toEqual([]);
  });

  it("asks publishers for no document", async () => {
    await openPage("/publisherinfo", { signupToken: "token" });
    expect(screen.queryByRole("button", { name: "Choose a file" })).toBeNull();
  });
});

describe("password reset", () => {
  it("sends the code, checks it and saves the password", async () => {
    replies["/api/auth/password-reset"] = [201, { reset_token: "token" }];
    replies["/api/auth/password-reset/verify"] = [200, { verified: true }];
    replies["/api/auth/password-reset/confirm"] = [200, { reset: true }];
    const router = await openPage("/forgot-password");
    await userEvent.type(screen.getByLabelText(/^Email/), "a@example.com{Enter}");
    const code = await screen.findByLabelText(/^6 digit code/);
    await headingIsFocused("Enter the code");
    expect(code.getAttribute("autocomplete")).toBe("one-time-code");
    expect(code.getAttribute("inputmode")).toBe("numeric");
    await userEvent.click(code);
    await userEvent.paste("123 456");
    await userEvent.keyboard("{Enter}");
    await waitFor(() => expect(sentTo("/api/auth/password-reset/verify")).toBeTruthy());
    expect(JSON.parse(String(sentTo("/api/auth/password-reset/verify")))).toEqual({
      reset_token: "token",
      code: "123456",
    });
    await headingIsFocused("Choose a new password");
    await userEvent.type(screen.getByLabelText(/^New password/), "N3w!Password");
    await userEvent.type(screen.getByLabelText(/^Repeat/), "N3w!Password{Enter}");
    await waitFor(() => expect(router.state.location.pathname).toBe("/login"));
    expect(screen.getByText("Password saved. Sign in with the new password.")).toBeTruthy();
  });

  it("can send a new code", async () => {
    replies["/api/auth/password-reset"] = [201, { reset_token: "second" }];
    replies["/api/auth/password-reset/verify"] = formError(422, "code_incorrect");
    await openPage("/verify", { resetToken: "first", identifier: "a@example.com" });
    await userEvent.click(screen.getByRole("button", { name: "Send a new code" }));
    expect(await screen.findByText("We sent a new code.")).toBeTruthy();
    await userEvent.type(screen.getByLabelText(/^6 digit code/), "111111{Enter}");
    expect(await screen.findByText("The code is not correct. Check it and try again.")).toBeTruthy();
    expect(JSON.parse(String(sentTo("/api/auth/password-reset/verify"))).reset_token).toBe("second");
  });

  it.each(["/verify", "/reset-password-otp"])("%s without a request goes back to the start", async (path) => {
    const router = await openPage(path);
    expect(router.state.location.pathname).toBe("/forgot-password");
  });

  it("saves the password from an email link", async () => {
    replies["/api/auth/password-reset/link"] = formError(410, "reset_expired");
    await openPage("/reset_password/link-token");
    await userEvent.type(screen.getByLabelText(/^New password/), "N3w!Password");
    await userEvent.type(screen.getByLabelText(/^Repeat/), "N3w!Password{Enter}");
    expect(await screen.findByText("This request has expired. Ask for a new code.")).toBeTruthy();
    expect(JSON.parse(String(sentTo("/api/auth/password-reset/link"))).token).toBe("link-token");
    expect(await accessibilityProblems()).toEqual([]);
  });

  it("says that SMS is not available", async () => {
    replies["/api/auth/password-reset"] = fieldErrors({ identifier: "sms_not_available" });
    await openPage("/forgot-password");
    await userEvent.type(screen.getByLabelText(/^Email/), "0790000000{Enter}");
    expect((await screen.findAllByText("We cannot send codes by SMS. Use your email address.")).length).toBe(
      2,
    );
  });
});
