import { rollChartlands, type DatSpec } from "./chartlands.js";
import { describeGenerators } from "./worldSuite.js";

const KINDS: Record<string, string[]> = {
  sort: ["odd", "bins", "name", "count", "venn", "carroll", "pairs"],
  graph: ["read", "most", "diff", "total", "twoStep", "tally", "key", "half", "draw", "table", "fill", "double"],
  plot: ["count", "common", "range", "fractionCount"],
  line: ["read", "trend", "between", "rise"],
  stat: ["mode", "range", "mean", "median", "outlier", "towers", "teams", "spread", "weighted"],
  pie: ["percent", "missing", "angle"],
  choose: ["graphType", "flaw", "bias", "question", "steps", "conclusion"],
  scatter: ["sort", "cause", "third", "line", "feature", "fairAverage"],
};
const SPECS = Object.entries(KINDS).flatMap(([family, kinds]) => kinds.map((kind) => ({ world: "dat", family, kind }) as unknown as DatSpec));

describeGenerators("Chartlands", rollChartlands, SPECS);
