import { Navigation, Phone } from "lucide-react";
import { useTranslation } from "react-i18next";
import { formatDistance } from "../i18n/format";
import { platform } from "../platform";
import { Button } from "./Button";

export interface Place {
  id: number;
  name: string;
  category: string;
  features: string[];
  address: string | null;
  phoneNumber: string | null;
  latitude: number;
  longitude: number;
  distanceMeters?: number;
}

export function PlaceCard({ place }: { place: Place }) {
  const { t, i18n } = useTranslation();
  return (
    <article className="flex h-full flex-col gap-3 rounded-slab border border-border-subtle more-contrast:border-2 bg-surface-raised p-5">
      <div>
        <h3 className="text-xl">
          <bdi>{place.name}</bdi>
        </h3>
        <p className="text-text-muted">{place.category}</p>
      </div>
      <dl className="grid gap-2">
        <div>
          <dt className="text-text-muted">{t("place.features")}</dt>
          <dd>
            <ul className="list-disc ps-5">
              {place.features.map((feature) => (
                <li key={feature}>{feature}</li>
              ))}
            </ul>
          </dd>
        </div>
        {place.address && (
          <div>
            <dt className="text-text-muted">{t("place.address")}</dt>
            <dd>
              <bdi>{place.address}</bdi>
            </dd>
          </div>
        )}
      </dl>
      {place.distanceMeters !== undefined && (
        <p className="font-semibold">
          {t("place.distance", { distance: formatDistance(place.distanceMeters, i18n.language) })}
        </p>
      )}
      <div className="mt-auto flex flex-wrap gap-3">
        <Button
          variant="secondary"
          icon={<Navigation className="size-5" />}
          aria-label={t("place.directionsTo", { name: place.name })}
          onPress={() => platform.openDirections(place)}
        >
          {t("common.directions")}
        </Button>
        {place.phoneNumber && (
          <Button
            variant="secondary"
            icon={<Phone className="size-5" />}
            aria-label={t("place.callPlace", { name: place.name })}
            onPress={() => platform.call(place.phoneNumber ?? "")}
          >
            {t("common.call")}
          </Button>
        )}
      </div>
    </article>
  );
}
