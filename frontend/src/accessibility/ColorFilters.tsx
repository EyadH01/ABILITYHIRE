import { COLOR_VISION_MATRICES, GRAYSCALE_MATRIX } from "./colorVisionMatrices.mjs";
import { COLOR_FILTER_IDS } from "./colorFilterIds";

const FILTER_MATRICES = { ...COLOR_VISION_MATRICES, grayscale: GRAYSCALE_MATRIX };

function filterValues(matrix: number[][]) {
  return [...matrix.map((row) => `${row.join(" ")} 0 0`), "0 0 0 1 0"].join(" ");
}

export function ColorFilters() {
  return (
    <svg aria-hidden className="absolute size-0">
      {COLOR_FILTER_IDS.map((id) => (
        <filter key={id} id={`color-filter-${id}`} colorInterpolationFilters="linearRGB">
          <feColorMatrix type="matrix" values={filterValues(FILTER_MATRICES[id])} />
        </filter>
      ))}
    </svg>
  );
}
