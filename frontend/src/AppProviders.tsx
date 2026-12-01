import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { I18nextProvider } from "react-i18next";
import { ApiError } from "./api/client";
import { ToastProvider } from "./components/ToastProvider";
import { i18n } from "./i18n/i18n";
import { PreferencesProvider } from "./preferences/PreferencesProvider";

const MAX_RETRIES = 2;

function shouldRetry(failureCount: number, error: Error) {
  return failureCount < MAX_RETRIES && !(error instanceof ApiError && error.status < 500);
}

export function AppProviders({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: shouldRetry } } }),
  );
  return (
    <I18nextProvider i18n={i18n}>
      <QueryClientProvider client={queryClient}>
        <PreferencesProvider>
          <ToastProvider>{children}</ToastProvider>
        </PreferencesProvider>
      </QueryClientProvider>
    </I18nextProvider>
  );
}
