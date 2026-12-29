import { rollPuzzleton, type PsrSpec } from "./puzzleton.js";
import { describeGenerators } from "./worldSuite.js";

const KINDS: Record<string, string[]> = {
  early: ["quantity", "fair", "explain", "enough", "tryAgain"],
  story: ["join", "separate", "compare", "partWhole", "groups", "share", "unknownStart", "unknownChange", "mixed", "chooseOp", "sentence", "sortWords", "represent", "twoStep", "barModel", "timesAs", "timesVsMore", "fractionBar", "convertSolve", "shopTrip"],
  check: ["inverse", "spotWrong", "sense", "missingInfo", "surplusInfo", "explain", "flawed", "errorSort", "calcKeys", "whenCalc", "reasonable"],
  combo: ["count", "list", "missing"],
  claim: ["ast", "astSort", "counter", "proofPicture", "proofLetters", "evidence", "consecutive"],
  heuristic: ["backwards", "simpler", "pattern", "whatNeed"],
};
const SPECS = Object.entries(KINDS).flatMap(([family, kinds]) => kinds.map((kind) => ({ world: "psr", family, kind }) as unknown as PsrSpec));

describeGenerators("Puzzleton", rollPuzzleton, SPECS);
