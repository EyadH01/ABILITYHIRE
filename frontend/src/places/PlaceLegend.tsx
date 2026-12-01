import { useTranslation } from "react-i18next";
import { PLACE_CATEGORIES, PLACE_CATEGORY_IDS } from "./placeCategories";
import { PlaceMarker } from "./PlaceMarker";

export function PlaceLegend() {
  const { t } = useTranslation();
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {PLACE_CATEGORY_IDS.map((category) => (
        <li key={category} className="flex items-center gap-3">
          <PlaceMarker category={category} className="size-10 shrink-0" />
          {t(PLACE_CATEGORIES[category].label)}
        </li>
      ))}
    </ul>
  );
}
