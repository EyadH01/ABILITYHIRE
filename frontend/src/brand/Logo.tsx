export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden className={className}>
      <g fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round">
        <path d="M12 37 22 11" />
        <path d="M36 37 26 11" />
      </g>
      <circle cx="24" cy="33" r="4.6" className="fill-guide forced-colors:fill-current" />
    </svg>
  );
}

export function Logo({ name }: { name: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="rounded-slab bg-brand-panel text-on-brand-panel">
        <LogoMark className="size-10" />
      </span>
      <bdi className="text-xl font-bold @max-[19rem]/header:sr-only">{name}</bdi>
    </span>
  );
}
