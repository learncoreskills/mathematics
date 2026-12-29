// Converts the Position & Movement (Wayfinder Reach) activities to generated world mini-games.
import { convertWorld, uncovered } from "./lib.mjs";

const s = (family, kind) => ({ world: "pos", family, kind });
const p = (k) => s("place", k);
const cp = () => s("copy", "layout");
const t = (k) => s("turn", k);
const r = (k) => s("route", k);
const c = (k) => s("coord", k);
const x = (k) => s("transform", k);
const sc = (k) => s("scale", k);

// activity id -> [land, spec]
const TABLE = {
  // Kindergarten
  "preschool-where-is-the-ball": ["K", p("where")],
  "teddy-room-tidy": ["K", p("where")],
  "find-the-toy": ["K", p("where")],
  "hide-the-teddy": ["K", p("where")],
  "behind-or-in-front": ["K", p("where")],
  "preschool-copy-build": ["K", cp()],
  "copy-my-layout": ["K", cp()],
  "preschool-robot-says": ["K", p("move")],
  "move-like-me": ["K", p("move")],
  "robot-dance-moves": ["K", p("move")],
  "preschool-routes": ["K", r("follow")],
  "robot-grid-moves": ["K", r("follow")],
  "tell-the-robot": ["K", r("write")],
  "treasure-map-route": ["K", r("write")],
  // Grade 1
  "syllabus-g1-left-and-right": ["G1", t("lr")],
  "left-right-simon": ["G1", t("lr")],
  "syllabus-g1-describes-route": ["G1", t("steps")],
  "follow-my-steps": ["G1", t("steps")],
  "syllabus-g2-describes-turns-quarter-half-three-quarter": ["G1", t("face")],
  "turn-the-puppet": ["G1", t("face")],
  "g1-route-robot-grid": ["G1", r("follow")],
  "floor-robot-obstacle-course": ["G1", r("write")],
  "syllabus-g1-locates-objects-on-a-plan": ["G1", r("planFind")],
  "classroom-plan-hunt": ["G1", r("planFind")],
  // Grade 2
  "robot-turn-trainer": ["G2", t("face")],
  "clock-hand-turns": ["G2", t("clock")],
  "clockwise-or-not-sort": ["G2", t("cwSort")],
  "spinner-turn-code": ["G2", t("name")],
  "syllabus-g2-describes-grid-position": ["G2", r("gridRef")],
  "treasure-grid-find": ["G2", r("gridRef")],
  "name-the-cell": ["G2", r("gridRef")],
  "grid-battle-places": ["G2", r("gridRef")],
  "map-landmark-refs": ["G2", r("planFind")],
  "syllabus-g2-writes-moves-to-reach-grid-target": ["G2", r("write")],
  "grid-token-route": ["G2", r("follow")],
  "shortest-route-challenge": ["G2", r("shortest")],
  "route-debug-robot": ["G2", r("write")],
  "turn-and-move-maze": ["G2", r("follow")],
  // Grade 3
  "syllabus-g3-uses-compass-directions-quarter-half-turns": ["G3", t("compass")],
  "syllabus-g4-uses-compass-points-and-turns": ["G3", t("face")],
  "compass-rose-run": ["G3", t("compass")],
  "syllabus-g3-relates-turns-to-right-angles": ["G3", t("name")],
  "robot-turn-commands": ["G3", t("face")],
  "syllabus-g3-uses-grid-references-and-routes": ["G3", r("gridRef")],
  "map-square-finder": ["G3", r("gridRef")],
  "route-describer": ["G3", r("write")],
  "syllabus-g4-plots-reads-coordinates-first-quadrant": ["G3", c("read")],
  "across-then-up-hop": ["G3", c("across")],
  "treasure-point-plot": ["G3", c("read")],
  // Grade 4
  "treasure-map-coordinates": ["G4", c("read")],
  "connect-the-vertices": ["G4", c("polygon")],
  "mystery-polygon-points": ["G4", c("complete")],
  "compass-rose-navigator": ["G4", t("eight")],
  "robot-turn-routes": ["G4", t("name")],
  "clock-turn-match": ["G4", t("clock")],
  "syllabus-g4-translates-reflects-shape-on-grid": ["G4", x("translate")],
  "slide-the-shape": ["G4", x("describe")],
  "syllabus-g4-reflects-point-in-mirror-line-on-grid": ["G4", x("reflect")],
  "mirror-point-hop": ["G4", x("reflect")],
  "mirror-grid-shapes": ["G4", x("reflect")],
  "mirror-line-mystery": ["G4", x("mirrorLine")],
  // Grade 5
  "syllabus-g5-uses-first-quadrant-coordinates-real-world": ["G5", c("blocks")],
  "syllabus-g5-plots-coordinates-all-four-quadrants": ["G5", c("quadrant")],
  "four-quadrant-battleship": ["G5", c("quadrant")],
  "complete-the-rectangle": ["G5", c("complete")],
  "mirror-point-hunt": ["G5", x("reflect")],
  "syllabus-g5-uses-scale-on-plan-or-map": ["G5", sc("map")],
  "map-distance-measurer": ["G5", sc("map")],
  "scale-a-room-plan": ["G5", sc("room")],
  "scale-ratio-match": ["G5", sc("ratio")],
  "syllabus-g5-translates-reflects-shapes-on-grid": ["G5", x("translate")],
  "slide-to-target-grid": ["G5", x("translate")],
  "describe-the-move-coordinates": ["G5", x("describe")],
  "mirror-line-grid-reflector": ["G5", x("reflect")],
  "reflect-in-axes-coordinates": ["G5", x("reflectAxis")],
  "syllabus-g5-rotates-shape-about-point": ["G5", x("rotate")],
  "turn-it-90-explorer": ["G5", x("rotate")],
  // Grade 6
  "enlarge-from-centre": ["G6", sc("enlarge")],
  "ray-and-measure": ["G6", sc("enlarge")],
  "shrink-ray": ["G6", sc("shrink")],
  "similar-or-not": ["G6", sc("similar")],
  "photocopier-puzzle": ["G6", sc("factor")],
  "square-count-grow": ["G6", sc("area")],
};

uncovered("POS", TABLE);
convertWorld({ worldName: "Wayfinder Reach", table: TABLE });
