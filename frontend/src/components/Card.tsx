import type { ReactNode } from "react";

export function Card({ children }: { children: ReactNode }) {
  return (
    <div className="grid gap-4 rounded-slab border border-border-subtle bg-surface-raised p-5 more-contrast:border-2">
      {children}
    </div>
  );
}
