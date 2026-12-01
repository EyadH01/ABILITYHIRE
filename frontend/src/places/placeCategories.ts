import {
  Accessibility,
  Bed,
  HeartPulse,
  Hospital,
  ShoppingBag,
  Stethoscope,
  Utensils,
  type LucideIcon,
} from "lucide-react";

export const MARKER_SHAPES = {
  square: "M8 5h24a3 3 0 0 1 3 3v24a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3Z",
  circle: "M20 4a16 16 0 1 0 0 32a16 16 0 1 0 0-32Z",
  diamond: "M20 2 38 20 20 38 2 20Z",
  hexagon: "M11 4h18l9 16-9 16H11L2 20Z",
  triangle: "M20 1 39 36H1Z",
  pentagon: "M20 2 38 15 31 37H9L2 15Z",
  octagon: "M13 3h14l10 10v14L27 37H13L3 27V13Z",
} as const;

type MarkerShape = keyof typeof MARKER_SHAPES;

interface PlaceCategoryDefinition {
  label: `placeCategory.${PlaceCategory}`;
  icon: LucideIcon;
  shape: MarkerShape;
  fill: string;
}

export type PlaceCategory =
  "hospitals" | "clinics" | "rehabilitation_centers" | "restaurants" | "hotels" | "shops" | "street_features";

export const PLACE_CATEGORIES: Record<PlaceCategory, PlaceCategoryDefinition> = {
  hospitals: {
    label: "placeCategory.hospitals",
    icon: Hospital,
    shape: "square",
    fill: "fill-category-hospitals",
  },
  clinics: {
    label: "placeCategory.clinics",
    icon: Stethoscope,
    shape: "circle",
    fill: "fill-category-clinics",
  },
  rehabilitation_centers: {
    label: "placeCategory.rehabilitation_centers",
    icon: HeartPulse,
    shape: "hexagon",
    fill: "fill-category-rehabilitation",
  },
  restaurants: {
    label: "placeCategory.restaurants",
    icon: Utensils,
    shape: "diamond",
    fill: "fill-category-restaurants",
  },
  hotels: { label: "placeCategory.hotels", icon: Bed, shape: "pentagon", fill: "fill-category-hotels" },
  shops: { label: "placeCategory.shops", icon: ShoppingBag, shape: "octagon", fill: "fill-category-shops" },
  street_features: {
    label: "placeCategory.street_features",
    icon: Accessibility,
    shape: "triangle",
    fill: "fill-category-street",
  },
};

export const PLACE_CATEGORY_IDS = Object.keys(PLACE_CATEGORIES) as PlaceCategory[];
