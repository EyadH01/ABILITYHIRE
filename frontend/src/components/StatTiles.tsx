import type { LucideIcon } from "lucide-react";
import { Link } from "react-router";

interface StatTile {
  label: string;
  value: number;
  to: string;
  icon: LucideIcon;
}

export function StatTiles({ tiles }: { tiles: StatTile[] }) {
  return (
    <ul className="grid grid-cols-2 gap-4 xl:grid-cols-4">
      {tiles.map(({ label, value, to, icon: Icon }) => (
        <li key={label}>
          <Link
            to={to}
            className="flex h-full min-h-24 flex-col justify-between gap-2 rounded-slab border border-border-subtle bg-surface-raised p-4 text-text no-underline hover:border-brand more-contrast:border-2"
          >
            <span className="flex items-center justify-between gap-2">
              <span className="underline underline-offset-4">{label}</span>
              <Icon aria-hidden className="size-5 shrink-0" />
            </span>{" "}
            <span className="text-title font-semibold">{value}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
