import { rollMetrovia, type MeaSpec } from "./metrovia.js";
import { describeGenerators } from "./worldSuite.js";

const KINDS: Record<string, string[]> = {
  words: ["attr", "wordSort", "compare", "order", "middle", "tool", "count", "mistake", "estUnits", "fullness"],
  scale: ["ruler", "kitchen", "jug", "thermo", "weather", "steps", "unlabelled"],
  convert: ["link", "convert", "mixed", "ladder", "unit", "estimate", "customary", "pace", "speedConv", "density"],
  shape: ["perim", "polygon", "perimMissing", "rectilinear", "areaCount", "areaRect", "areaL", "areaPerim", "fenceBudget", "areaMissing", "parallelogram", "triangle", "volume", "compound", "mlcm3", "layers", "prismSort", "triPrism", "cylinder"],
  circle: ["pi", "circumference", "area", "rVsD", "compare", "parts"],
  rate: ["speed", "distance", "time", "dst"],
};
const SPECS = Object.entries(KINDS).flatMap(([family, kinds]) => kinds.map((kind) => ({ world: "mea", family, kind }) as unknown as MeaSpec));

describeGenerators("Metrovia", rollMetrovia, SPECS);
