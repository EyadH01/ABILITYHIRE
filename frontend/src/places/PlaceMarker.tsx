import { classNames } from "../components/classNames";
import { MARKER_SHAPES, PLACE_CATEGORIES, type PlaceCategory } from "./placeCategories";

interface PlaceMarkerProps {
  category: PlaceCategory;
  isSelected?: boolean;
  className?: string;
}

const ICON_BOXES = {
  square: { x: 9, y: 9, size: 22 },
  circle: { x: 10, y: 10, size: 20 },
  diamond: { x: 11, y: 11, size: 18 },
  hexagon: { x: 10, y: 10, size: 20 },
  triangle: { x: 12.5, y: 17, size: 15 },
  pentagon: { x: 10.5, y: 11, size: 19 },
  octagon: { x: 9.5, y: 9.5, size: 21 },
};

export function PlaceMarker({ category, isSelected = false, className }: PlaceMarkerProps) {
  const { icon: Icon, shape, fill } = PLACE_CATEGORIES[category];
  const box = ICON_BOXES[shape];
  return (
    <svg
      viewBox="-4 -4 48 48"
      aria-hidden
      className={classNames("overflow-visible", isSelected && "scale-130", className)}
    >
      <path
        d={MARKER_SHAPES[shape]}
        className="fill-none stroke-text"
        strokeWidth={isSelected ? 9 : 6}
        strokeLinejoin="round"
      />
      <path
        d={MARKER_SHAPES[shape]}
        className={classNames(fill, "stroke-on-category")}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <Icon x={box.x} y={box.y} width={box.size} height={box.size} className="text-on-category" />
    </svg>
  );
}
