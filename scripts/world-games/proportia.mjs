// Converts the Decimals, Percent & Ratio (Proportia) activities to generated world mini-games.
import { convertWorld, uncovered } from "./lib.mjs";

const s = (family, kind, extra = {}) => ({ world: "rp", family, kind, ...extra });
const dec = (kind, extra) => s("decimal", kind, extra);
const fdp = (kind, extra) => s("fdp", kind, extra);
const pct = (kind) => s("percent", kind);
const mul = (kind) => s("multiplier", kind);
const rat = (kind, extra) => s("ratio", kind, extra);

// activity id -> [land, spec]
const TABLE = {
  // Grade 3
  "syllabus-g3-reads-decimal-in-price-and-measurement": ["G3", dec("point")],
  "point-meaning-sort": ["G3", dec("pointSort")],
  "syllabus-g4-says-value-of-decimal-digits-to-hundredths": ["G3", dec("value", { places: 2 })],
  "decimal-place-value-mat": ["G3", dec("mat", { places: 2 })],
  "syllabus-g4-compares-orders-decimals-to-two-places": ["G3", dec("compare", { places: 2 })],
  "decimal-duel": ["G3", dec("duel", { places: 2 })],
  "decimal-number-line-jump": ["G3", dec("line", { places: 1 })],
  "syllabus-g4-rounds-decimals-to-nearest-whole-number": ["G3", dec("round")],
  "which-whole-snap": ["G3", dec("snap")],
  "syllabus-g4-tenths-hundredths-as-decimals-number-line": ["G3", fdp("fracDec")],
  "fraction-to-decimal-match": ["G3", fdp("fracDec", { den: 100 })],
  "quarter-coin-decimals": ["G3", fdp("bench", { money: true })],
  "half-quarter-decimal-cards": ["G3", fdp("bench")],
  "syllabus-g4-add-subtract-decimals-two-places": ["G3", dec("add", { places: 1 })],
  "tenths-tape-measure": ["G3", dec("add", { places: 1, ctx: "measure" })],
  // Grade 4
  "syllabus-g5-compares-orders-decimals-three-places": ["G4", dec("order", { places: 3 })],
  "decimal-duel-cards": ["G4", dec("duel", { places: 3 })],
  "decimal-number-line-pins": ["G4", dec("line", { places: 2 })],
  "decimal-between-hunt": ["G4", dec("between", { places: 3 })],
  "round-the-price-tag": ["G4", dec("round", { ctx: "money" })],
  "measure-sum-lab": ["G4", dec("add", { places: 2, ctx: "measure" })],
  "syllabus-g4-understands-percentage-as-out-of-100": ["G4", pct("paint")],
  "syllabus-g5-understands-percent-out-of-100": ["G4", pct("meaning")],
  "hundred-grid-painter": ["G4", pct("squares")],
  "percent-fraction-decimal-match": ["G4", fdp("match")],
  "benchmark-percent-line": ["G4", fdp("line")],
  // Grade 5
  "syllabus-g5-converts-fluently-fractions-decimals-percentages": ["G5", fdp("machine")],
  "fraction-to-decimal-machine": ["G5", fdp("machine", { to: "dec" })],
  "fdp-card-match": ["G5", fdp("match")],
  "fdp-ranking-ladder": ["G5", fdp("order")],
  "closest-to-half-sorter": ["G5", fdp("half")],
  "syllabus-g5-finds-any-percentage-of-quantity": ["G5", pct("of")],
  "percent-by-building-blocks": ["G5", pct("blocks")],
  "syllabus-g5-calculates-percentage-increase-decrease": ["G5", pct("change")],
  "sale-sign-puzzle": ["G5", pct("sale")],
  "what-percent-spinner": ["G5", pct("whatPct")],
  "test-score-percent-cards": ["G5", pct("whatPct")],
  "percent-detective": ["G5", pct("whole")],
  "reverse-the-sale": ["G5", pct("reverse")],
  "ratio-tower-match": ["G5", rat("write")],
  "ratio-simplify-race": ["G5", rat("simplify")],
  "syllabus-g5-understands-ratio-shares-quantity": ["G5", rat("share")],
  "share-the-prize-ratio": ["G5", rat("share", { ctx: "money" })],
  "syllabus-g5-solves-simple-scaling-problems": ["G5", rat("scale")],
  "recipe-ratio-mixer": ["G5", rat("recipe")],
  "speed-and-rate-race": ["G5", rat("rate", { ctx: "speed" })],
  "unit-rate-grocery": ["G5", rat("rate", { ctx: "grocery" })],
  "unit-conversion-ratio-puzzle": ["G5", rat("convert")],
  "conversion-chain-builder": ["G5", rat("convert", { ctx: "chain" })],
  // Grade 6
  "multiplier-machine": ["G6", mul("apply")],
  "percent-to-multiplier-match": ["G6", mul("match")],
  "why-not-back-to-start": ["G6", mul("notBack")],
  "chain-the-change": ["G6", mul("chain")],
  "undo-the-percent": ["G6", mul("reverse")],
  "sale-detective": ["G6", mul("reverse")],
  "percent-error-dartboard": ["G6", mul("error")],
  "estimate-then-error": ["G6", mul("error")],
  "ratio-simplifier": ["G6", rat("onen")],
  "which-mix-is-stronger": ["G6", rat("stronger")],
  "three-part-share": ["G6", rat("share3")],
  "ratio-recipe-split": ["G6", rat("share3")],
  "find-the-k": ["G6", rat("kpair")],
  "proportion-table-fill": ["G6", rat("table")],
  "direct-or-inverse": ["G6", rat("dirInv")],
  "workers-and-days": ["G6", rat("workers")],
  "recipe-scaler-trap": ["G6", rat("trap")],
  "add-or-multiply-sort": ["G6", rat("addMult")],
};

uncovered("RP", TABLE);
convertWorld({ worldName: "Proportia", table: TABLE });
