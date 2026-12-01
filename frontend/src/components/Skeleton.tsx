import { useTranslation } from "react-i18next";

export function Skeleton({ lines = 3 }: { lines?: number }) {
  const { t } = useTranslation();
  return (
    <div role="status" className="grid gap-3">
      <span className="sr-only">{t("common.loading")}</span>
      {Array.from({ length: lines }, (_, line) => (
        <span
          key={line}
          aria-hidden
          className="h-5 animate-[skeleton-pulse_1.6s_ease-in-out_infinite] rounded-slab bg-neutral-surface last:w-2/3"
        />
      ))}
    </div>
  );
}
