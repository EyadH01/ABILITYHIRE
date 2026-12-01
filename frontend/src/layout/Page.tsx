import type { ReactNode } from "react";

export function Page({ children }: { children: ReactNode }) {
  return <div className="page-width grid content-start gap-8 py-8">{children}</div>;
}
