import { rollGeomeria, type GeoSpec } from "./geomeria.js";
import { describeGenerators } from "./worldSuite.js";

const KINDS: Record<string, string[]> = {
  flat: ["name", "rect", "match", "sides", "corners", "curvedSort", "triangle", "around", "build", "solid", "flatSolid", "rollStack"],
  props: ["polyName", "polyCount", "clues", "oddOne", "solidCount", "nPrism", "rows", "sortProps"],
  sym: ["lines", "symSort"],
  angle: ["type", "compare", "read", "line", "point", "tri", "quad", "vert", "pairs", "parallel", "chain", "reason", "reasonCheck", "right"],
  lines: ["relation", "family", "direction", "segment", "collinear", "straightSort"],
  tri: ["sides", "angles", "sortSides", "sortAngles", "ineq", "limit", "congruent", "rigid"],
  circ: ["parts", "flip", "compass", "box"],
  solid: ["net", "views", "total"],
  quad: ["hierarchy", "regular", "lean", "parts", "equalParts", "equalArea", "diagonals"],
};
const SPECS = Object.entries(KINDS).flatMap(([family, kinds]) => kinds.map((kind) => ({ world: "geo", family, kind }) as unknown as GeoSpec));

describeGenerators("Geomeria", rollGeomeria, SPECS);
