// Converts the Probability (Chancery) activities to generated world mini-games.
import { convertWorld, uncovered } from "./lib.mjs";

const s = (family, kind, extra = {}) => ({ world: "prb", family, kind, ...extra });
const ch = (kind) => s("chance", kind);
const out = (kind) => s("outcomes", kind);
const cmp = (kind) => s("compare", kind);
const pr = (kind) => s("prob", kind);
const ex = (kind) => s("experiment", kind);

// activity id -> [land, spec]
const TABLE = {
  // Grade 1
  "syllabus-g1-certain-possible-impossible": ["G1", ch("sort")],
  "syllabus-g2-describes-events-certain-likely-unlikely-impossible": ["G1", ch("bag")],
  "sure-maybe-never-sort": ["G1", ch("sort")],
  "spinner-guess": ["G1", ch("bag")],
  "bag-of-colours-guess": ["G1", ch("bag")],
  // Grade 2
  "certain-or-impossible-sort": ["G2", ch("sort2")],
  "bag-of-same-colour": ["G2", ch("same")],
  "likely-bag-guess": ["G2", ch("bag")],
  "chance-word-line": ["G2", ch("words")],
  "coin-and-dice-outcomes": ["G2", out("list")],
  "all-the-outcomes-list": ["G2", out("list")],
  "spinner-outcomes-match": ["G2", out("list")],
  // Grade 3
  "syllabus-g4-lists-outcomes-and-judges-equally-likely": ["G3", out("list")],
  "outcome-lister": ["G3", out("two")],
  "syllabus-g3-compares-likelihood-of-outcomes": ["G3", cmp("more")],
  "spinner-lab": ["G3", cmp("more")],
  "fair-or-rigged-dice": ["G3", cmp("tally")],
  "tally-then-compare": ["G3", ex("predict")],
  // Grade 4
  "spinner-fairness-lab": ["G4", cmp("fairSort")],
  "fair-or-not-sort": ["G4", cmp("fairSort")],
  "build-an-unfair-game": ["G4", cmp("twice")],
  "fair-share-spinner-builder": ["G4", cmp("design")],
  // Grade 5
  "syllabus-g5-uses-language-of-chance": ["G5", ch("line")],
  "probability-line-sorter": ["G5", ch("line")],
  "spinner-fraction-maker": ["G5", pr("fraction")],
  "bag-of-marbles-fraction": ["G5", pr("fraction")],
  "fair-spinner-designer": ["G5", cmp("design")],
  "fair-or-unfair-sorter": ["G5", cmp("fairSort")],
  "syllabus-g5-compares-observed-frequencies-with-prediction": ["G5", ex("predict")],
  "predict-then-roll-lab": ["G5", ex("predict")],
  "trials-slider-lab": ["G5", ex("trials")],
  "fair-or-rigged-detective": ["G5", cmp("rigged")],
  // Grade 6
  "missing-outcome-hunt": ["G6", out("missing")],
  "two-dice-grid": ["G6", pr("grid")],
  "sum-frequency-chart": ["G6", pr("sumFreq")],
  "tree-diagram-maze": ["G6", pr("tree")],
  "grow-the-tree": ["G6", pr("tree")],
  "probability-card-match": ["G6", pr("match")],
  "all-outcomes-add-up": ["G6", pr("sum")],
  "roll-it-many-times": ["G6", ex("trials")],
  "lucky-streak-detective": ["G6", ex("streak")],
  "fair-game-designer": ["G6", ex("fairFix")],
  "rigged-or-fair": ["G6", ex("fairGame")],
};

uncovered("PRB", TABLE);
convertWorld({ worldName: "Chancery", table: TABLE });
