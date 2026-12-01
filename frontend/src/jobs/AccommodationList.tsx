import {
  Accessibility,
  AudioLines,
  Bus,
  Clock,
  Ear,
  Hand,
  House,
  MonitorCog,
  Toilet,
  type LucideIcon,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import type { Accommodation } from "./job";

const ACCOMMODATION_ICONS: Record<Accommodation, LucideIcon> = {
  wheelchair_access: Accessibility,
  screen_reader_friendly_tools: AudioLines,
  sign_language_support: Hand,
  flexible_hours: Clock,
  remote_option: House,
  accessible_transport: Bus,
  quiet_workspace: Ear,
  assistive_technology_provided: MonitorCog,
  accessible_restroom: Toilet,
};

export function AccommodationList({ accommodations }: { accommodations: Accommodation[] }) {
  const { t } = useTranslation();
  return (
    <ul aria-label={t("jobs.accommodations")} className="flex flex-wrap gap-2">
      {accommodations.map((tag) => {
        const Icon = ACCOMMODATION_ICONS[tag];
        return (
          <li
            key={tag}
            className="inline-flex items-center gap-1.5 rounded-bar border border-border-subtle bg-surface px-3 py-0.5 more-contrast:border-2"
          >
            <Icon aria-hidden className="size-4 shrink-0" />
            {t(`accommodation.${tag}`)}
          </li>
        );
      })}
    </ul>
  );
}
