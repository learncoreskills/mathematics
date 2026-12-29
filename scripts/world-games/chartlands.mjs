// Converts the Data (Chartlands) activities to generated world mini-games.
import { convertWorld, uncovered } from "./lib.mjs";

const s = (family, kind) => ({ world: "dat", family, kind });
const so = (k) => s("sort", k);
const g = (k) => s("graph", k);
const p = (k) => s("plot", k);
const ln = (k) => s("line", k);
const st = (k) => s("stat", k);
const pi = (k) => s("pie", k);
const ch = (k) => s("choose", k);
const sc = (k) => s("scatter", k);

// activity id -> [land, spec]
const TABLE = {
  // Kindergarten
  "preschool-odd-one-out": ["K", so("odd")],
  "preschool-sort-into-bins": ["K", so("bins")],
  "sort-the-laundry": ["K", so("bins")],
  "preschool-name-the-group": ["K", so("name")],
  "guess-my-rule": ["K", so("name")],
  "preschool-sort-and-count": ["K", so("count")],
  "shoe-shop-pairs": ["K", so("pairs")],
  "count-the-groups": ["K", so("count")],
  "preschool-picture-graph": ["K", g("read")],
  "real-object-graph": ["K", g("most")],
  // Grade 1
  "syllabus-g1-sorts-objects-by-criterion": ["G1", so("bins")],
  "mystery-rule-sort": ["G1", so("name")],
  "venn-hoops-sort": ["G1", so("venn")],
  "carroll-table-fill": ["G1", so("carroll")],
  "pictogram-build": ["G1", g("draw")],
  "block-graph-stack": ["G1", g("draw")],
  "syllabus-g1-reads-simple-pictogram": ["G1", g("read")],
  "more-or-fewer-detective": ["G1", g("diff")],
  // Grade 2
  "syllabus-g2-tally-chart-bar-chart": ["G2", g("tally")],
  "tally-the-playground": ["G2", g("tally")],
  "tally-gate-count": ["G2", g("fill")],
  "syllabus-g2-pictograms-block-graphs-bar-graphs": ["G2", g("read")],
  "pictogram-key-builder": ["G2", g("key")],
  "half-symbol-read": ["G2", g("half")],
  "block-to-bar-switch": ["G2", g("read")],
  "label-the-bars": ["G2", g("most")],
  "table-to-graph-match": ["G2", g("table")],
  "fill-the-survey-table": ["G2", g("fill")],
  "syllabus-g2-answers-total-and-comparison-questions-from-graph": ["G2", g("total")],
  "graph-question-quest": ["G2", g("diff")],
  "how-many-more-bars": ["G2", g("diff")],
  "syllabus-g2-records-measurements-on-line-plot": ["G2", p("count")],
  "pencil-length-plot": ["G2", p("count")],
  "read-the-dot-plot": ["G2", p("common")],
  "build-graph-from-data": ["G2", g("draw")],
  "survey-question-picker": ["G2", ch("question")],
  // Grade 3
  "syllabus-g3-reads-bar-chart-pictogram-scale": ["G3", g("read")],
  "symbol-worth-reader": ["G3", g("half")],
  "draw-the-pictogram": ["G3", g("draw")],
  "syllabus-g4-reads-bar-charts-and-double-bar-charts": ["G3", g("read")],
  "scale-bar-builder": ["G3", g("draw")],
  "syllabus-g3-answers-comparison-questions-from-table": ["G3", g("table")],
  "syllabus-g4-reads-two-way-tables-and-timetables": ["G3", so("carroll")],
  "syllabus-g3-answers-how-many-more-fewer-and-total-questions": ["G3", g("diff")],
  "gap-finder": ["G3", g("diff")],
  "two-step-chart-quest": ["G3", g("twoStep")],
  "syllabus-g3-reads-line-plots-in-halves-and-quarters": ["G3", p("fractionCount")],
  "plot-reader-puzzle": ["G3", p("range")],
  "syllabus-g4-draws-line-plots-with-fractions-of-a-unit": ["G3", p("fractionCount")],
  "measure-and-plot-leaves": ["G3", p("fractionCount")],
  "syllabus-g3-plans-a-simple-investigation": ["G3", ch("steps")],
  "survey-sticker-wall": ["G3", ch("question")],
  "investigation-report": ["G3", ch("conclusion")],
  // Grade 4
  "bar-chart-scale-builder": ["G4", g("read")],
  "compare-two-groups-double-bars": ["G4", g("double")],
  "double-bar-question-cards": ["G4", g("double")],
  "syllabus-g4-draws-reads-line-graph-trend": ["G4", ln("read")],
  "temperature-line-drawer": ["G4", ln("rise")],
  "trend-story-match": ["G4", ln("trend")],
  "line-graph-story-writer": ["G4", ln("trend")],
  "fill-the-two-way-table": ["G4", so("carroll")],
  "ruler-measure-line-plot": ["G4", p("fractionCount")],
  "line-plot-difference-puzzles": ["G4", p("range")],
  "syllabus-g4-poses-questions-collects-data-picks-graph": ["G4", ch("graphType")],
  "question-sharpener": ["G4", ch("question")],
  "survey-to-graph-studio": ["G4", ch("graphType")],
  "graph-type-matchmaker": ["G4", ch("graphType")],
  // Grade 5
  "syllabus-g4-finds-mode-range-data-set": ["G5", st("mode")],
  "data-set-mode-range-cards": ["G5", st("range")],
  "syllabus-g5-calculates-mean": ["G5", st("mean")],
  "level-the-towers-mean": ["G5", st("towers")],
  "outlier-mean-trap": ["G5", st("outlier")],
  "which-average-best": ["G5", st("outlier")],
  "syllabus-g5-finds-median-mode-range": ["G5", st("median")],
  "median-line-up-queue": ["G5", st("median")],
  "syllabus-g5-reads-pie-chart-fractions-percentages": ["G5", pi("percent")],
  "pie-slice-percent-match": ["G5", pi("missing")],
  "build-a-pie-from-percentages": ["G5", pi("angle")],
  "pie-from-fractions-strip": ["G5", pi("percent")],
  "syllabus-g5-reads-line-graphs-with-two-series": ["G5", ln("read")],
  "estimate-between-points": ["G5", ln("between")],
  "best-graph-chooser": ["G5", ch("graphType")],
  "same-data-three-graphs": ["G5", ch("graphType")],
  "syllabus-g5-spots-misleading-graph": ["G5", ch("flaw")],
  "truncated-axis-lens": ["G5", ch("flaw")],
  "biased-sample-survey-spotter": ["G5", ch("bias")],
  // Grade 6
  "height-vs-armspan": ["G6", sc("feature")],
  "scatter-builder": ["G6", sc("feature")],
  "correlation-sort": ["G6", sc("sort")],
  "story-to-scatter": ["G6", sc("sort")],
  "best-fit-slider": ["G6", sc("line")],
  "estimate-from-the-line": ["G6", sc("line")],
  "correlation-or-cause": ["G6", sc("cause")],
  "hidden-third-thing": ["G6", sc("third")],
  "which-team-is-better": ["G6", st("teams")],
  "same-mean-different-spread": ["G6", st("spread")],
  "weighted-grade-lab": ["G6", st("weighted")],
  "fair-average-or-not": ["G6", sc("fairAverage")],
};

uncovered("DAT", TABLE);
convertWorld({ worldName: "Chartlands", table: TABLE });
