import { rollChancery, type PrbSpec } from "./chancery.js";
import { describeGenerators } from "./worldSuite.js";

const KINDS: Record<string, string[]> = {
  chance: ["sort", "sort2", "bag", "same", "words", "line"],
  outcomes: ["list", "two", "missing"],
  compare: ["more", "fairSort", "twice", "design", "tally", "rigged"],
  prob: ["fraction", "match", "sum", "grid", "sumFreq", "tree"],
  experiment: ["predict", "trials", "streak", "fairGame", "fairFix"],
};
const SPECS = Object.entries(KINDS).flatMap(([family, kinds]) =>
  kinds.map((kind) => ({ world: "prb", family, kind }) as unknown as PrbSpec),
);

describeGenerators("Chancery", rollChancery, SPECS);
