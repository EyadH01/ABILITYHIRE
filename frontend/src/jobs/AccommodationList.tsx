import { Check } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { Accommodation } from "./job";

export function AccommodationList({ accommodations }: { accommodations: Accommodation[] }) {
  const { t } = useTranslation();
  return (
    <ul className="flex flex-wrap gap-2">
      {accommodations.map((tag) => (
        <li
          key={tag}
          className="inline-flex items-center gap-1.5 rounded-bar border border-border-subtle bg-surface px-3 py-0.5 more-contrast:border-2"
        >
          <Check aria-hidden className="size-4 shrink-0" />
          {t(`accommodation.${tag}`)}
        </li>
      ))}
    </ul>
  );
}
