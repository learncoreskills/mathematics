import { rollZoomia, type FlSpec } from "./zoomia.js";
import { describeGenerators } from "./worldSuite.js";

const KINDS: Record<string, string[]> = {
  facts: [
    "est",
    "double",
    "half",
    "near",
    "quick",
    "bond",
    "countOn",
    "makeTen",
    "thinkAdd",
    "subTen",
  ],
  bridge: ["add", "sub", "step", "hop", "hop100", "add100", "sub100"],
  tens: [
    "pm10",
    "pmTens",
    "hundreds",
    "derive",
    "bond100",
    "times10",
    "timesTens",
    "zeros",
    "digit",
  ],
  mental: [
    "split",
    "compensate",
    "dh",
    "splitMult",
    "decimals",
    "decPartners",
    "deriveFact",
    "unitFrac",
    "pct",
    "pctBuild",
    "halveHalve",
    "strategy",
    "headOrPaper",
  ],
  estimate: [
    "round10",
    "roundHop",
    "roundSort",
    "midpoint",
    "estSum",
    "receipt",
    "estProd",
    "estQuot",
    "exact",
    "magnitude",
    "tooBig",
    "fermi",
    "fermiChain",
  ],
  check: ["inverse", "detective", "threeWay", "undo"],
  recall: ["table", "judge", "families", "square", "squarePick", "pow2", "grains"],
};
const SPECS = Object.entries(KINDS).flatMap(([family, kinds]) =>
  kinds.map((kind) => ({ world: "fl", family, kind }) as unknown as FlSpec),
);

describeGenerators("Zoomia", rollZoomia, SPECS);
