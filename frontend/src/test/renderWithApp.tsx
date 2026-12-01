import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import axe from "axe-core";
import type { ReactNode } from "react";
import { I18nextProvider } from "react-i18next";
import { createMemoryRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { ToastProvider } from "../components/ToastProvider";
import { i18n } from "../i18n/i18n";
import type { Language } from "../preferences/preferences";
import { PreferencesProvider } from "../preferences/PreferencesProvider";

interface RenderOptions {
  language?: Language;
  path?: string;
}

export function renderWithApp(content: ReactNode, { language = "en", path = "/" }: RenderOptions = {}) {
  void i18n.changeLanguage(language);
  document.documentElement.lang = language;
  document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
  const router = createMemoryRouter([{ path: "*", element: content }], { initialEntries: [path] });
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <I18nextProvider i18n={i18n}>
      <QueryClientProvider client={queryClient}>
        <PreferencesProvider>
          <ToastProvider>
            <RouterProvider router={router} />
          </ToastProvider>
        </PreferencesProvider>
      </QueryClientProvider>
    </I18nextProvider>,
  );
}

export async function accessibilityProblems(container: Element = document.body) {
  const { violations } = await axe.run(
    { include: [container], exclude: ["[data-live-announcer]"] },
    {
      rules: {
        "color-contrast": { enabled: false },
        region: { enabled: false },
        "landmark-unique": { enabled: false },
      },
    },
  );
  return violations.map(({ id, nodes }) => `${id}: ${nodes[0]?.html}`);
}
