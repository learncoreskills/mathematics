import type { SceneBase } from "@learncoreskills/plugin-engine";

import type { PlateId, SlicePlate } from "../../../fractopia-games/sliceFix.js";
import type { Door } from "../../../fractopia-games/doorPaint.js";
import type { StripStackPayload } from "../../../fractopia-games/stripStack.js";
import type { CoinSwapPayload } from "../../../fractopia-games/coinSwap.js";
import type { StoneNamesPayload } from "../../../fractopia-games/stoneNames.js";
import type { TrackLabelsPayload } from "../../../fractopia-games/trackLabels.js";
import type { PairOffPayload } from "../../../fractopia-games/pairOff.js";
import type { RingGroupsPayload } from "../../../fractopia-games/ringGroups.js";
import type { BuildPartPayload } from "../../../fractopia-games/buildPart.js";

// Fractopia mini-games: one scene type, ten game mechanics. The activity's generator rolls the numbers
// (so every question is new) and ships them here; the game answers inside the scene with one string
// that equals the question's correctId.

export interface Frac {
  n: number;
  d: number;
}

/** How a country looks: its continent's palette and a mood that picks the decorations and the mascot. */
export interface GameSkin {
  /** The continent (grade) the country sits in: K, G1 … G6. */
  land: string;
  hero: string;
  c1: string;
  c2: string;
  ink: string;
  /** Floating scenery, drawn behind the game. */
  deco: string[];
  /** The bakery treat the game uses for its food (slices, items). */
  treat: string;
  /** Short place name shown on the banner chip, already translated by the generator. */
  place: string;
}

export type GameKind =
  | "pizza-chef"
  | "fair-inspector"
  | "frog-hop"
  | "cake-duel"
  | "treat-catch"
  | "share-crew"
  | "order-train"
  | "brick-builder"
  | "oven-machine"
  | "balloon-pop"
  | "cake-check"
  | "fold-flat"
  | "half-baskets"
  | "quarter-fold"
  | "pizza-box"
  | "toy-deal"
  | "missing-plate"
  | "line-cutter"
  | "wobbly-cut"
  | "share-sort"
  | "cutter-pick"
  | "flip-pair"
  | "sign-write"
  | "slice-fix"
  | "door-paint"
  | "strip-stack"
  | "coin-swap"
  | "pair-off"
  | "ring-groups"
  | "build-part"
  | "stone-names"
  | "track-labels";

interface GameBase extends SceneBase {
  type: "fraction-game";
  game: GameKind;
  skin: GameSkin;
  /** Translated words the game shows (button names, banner), supplied by the activity's strings. */
  ui: Record<string, string>;
}

/** Shade `n` of `d` slices for a customer, then serve. Answer: how many slices are coloured. */
export interface PizzaChefGame extends GameBase {
  game: "pizza-chef";
  d: number;
  n: number;
  shape: "pizza" | "bar";
}

/** A knife cuts the treat; stamp FAIR or NOT FAIR. Answer: `fair` | `unfair`. */
export interface FairInspectorGame extends GameBase {
  game: "fair-inspector";
  shape: "pizza" | "bar";
  parts: number;
  /** Unequal boundaries (0..1 exclusive) of an unfair cut. */
  cuts?: number[];
}

/** A frog on lily pads. `hop`: tap the pad to jump to (answer: its index). `read`: the frog sits on `marker`, pick its name (answer: choice id). */
export interface FrogHopGame extends GameBase {
  game: "frog-hop";
  mode: "hop" | "read";
  den: number;
  max: number;
  /** hop: the fraction asked, as a label. */
  ask?: string;
  marker?: number;
  choices?: { id: string; label: string }[];
  labels: "wholes" | "all" | "none";
}

/** Two cakes: tap the one that is bigger / smaller (or the equals sign). Answer: `a` | `b` | `eq`. */
export interface CakeDuelGame extends GameBase {
  game: "cake-duel";
  a: Frac;
  b: Frac;
  ask: "bigger" | "smaller";
  allowEqual: boolean;
}

/** Treats float by; catch every one that matches. Answer: the caught ids, sorted, `,`-joined. */
export interface TreatCatchGame extends GameBase {
  game: "treat-catch";
  target: string;
  items: { id: string; label: string }[];
}

/** Deal `total` treats onto `groups` plates, then serve `take` plates. Answer: the treats on the served plates. */
export interface ShareCrewGame extends GameBase {
  game: "share-crew";
  total: number;
  groups: number;
  take: number;
}

/** Hitch the fraction cars to the engine in order. Answer: the car ids in hitched order, `,`-joined. */
export interface OrderTrainGame extends GameBase {
  game: "order-train";
  items: { id: string; label: string; value: number }[];
  dir: "asc" | "desc";
}

/** Stack `unit`-sized bricks beside a target bar. Answer: how many bricks. */
export interface BrickBuilderGame extends GameBase {
  game: "brick-builder";
  /** Each brick is 1/`unitD` of a whole. */
  unitD: number;
  /** The target bar to match, as `n/d` of a whole (drawn as a bar when `show` is `bar`, named when `label`, hidden when `none`). */
  target: Frac;
  show: "bar" | "label" | "none";
  /** Most bricks that fit. */
  cap: number;
}

/** Dial a number into the oven. Answer: `n/d`, `w n/d` or `w`. */
export interface OvenMachineGame extends GameBase {
  game: "oven-machine";
  /** The recipe on the oven's door, e.g. `1/2 + 1/3`. */
  expr: string;
  mode: "frac" | "mixed" | "whole";
  maxN: number;
  maxD: number;
}

/** Balloons float up: pop the right one. Answer: the balloon's id. */
export interface BalloonPopGame extends GameBase {
  game: "balloon-pop";
  options: { id: string; label: string }[];
  /** An optional picture above the balloons. */
  picture?: { kind: "pizza" | "bar" | "line"; parts: number; shaded: number; max?: number };
}

/** Lay one cake piece on another to compare them. Answer: `fair` | `unfair`. */
export interface CakeCheckGame extends GameBase {
  game: "cake-check";
  shape: "strip" | "corner" | "slant" | "wedge";
  height: number;
  /** One per piece: its width (wedge: angle in degrees). */
  sizes: number[];
  /** One per piece: its starting turn in degrees. */
  rots: number[];
  /** Whether the child can turn the pieces. */
  turns: boolean;
}

/** Fold a pastry sheet so its two sides match, then name one half. Answer: `half` | `uneven` | `sticks` | `old`. */
export interface FoldFlatGame extends GameBase {
  game: "fold-flat";
  shape: "square" | "rectangle" | "triangle" | "house" | "diamond" | "kite" | "trapezoid" | "arrow" | "heart" | "hexagon" | "gem";
  /** How far the sheet is turned, in degrees. */
  turn: number;
  /** A fold the sheet already has: the crease made by laying the first of these corners on the second (not its ends). */
  crease: [number, number] | null;
}

/** Toss each biscuit into "a half" or "not a half". Answer: one `y` or `n` per biscuit, in belt order. */
export interface HalfBasketsGame extends GameBase {
  game: "half-baskets";
  /** Each biscuit: the outlines of its parts (in a 100 x 100 box) and which part is iced. */
  items: { pieces: [number, number][][]; shaded: number }[];
}

/** Fold a pastry twice into quarters, open it and name one part. Answer: `quarter` | `half` | `whole` | `uneven` | `shape`. */
export interface QuarterFoldGame extends GameBase {
  game: "quarter-fold";
  shape: "square" | "rectangle" | "diamond" | "circle";
  turn: number;
  angles: number[];
  step: number;
  reach: [number, number];
  start: [{ angle: number; at: number }, { angle: number; at: number }];
  target: "blocks" | "strips" | "triangles" | null;
}

/** Fill the box with equal slices for the friends, then name one. Answer: the slices in sixtieths, `=`, `h` or `q`. */
export interface PizzaBoxGame extends GameBase {
  game: "pizza-box";
  friends: 2 | 4;
  shape: "round" | "pan";
  /** The loose slice sizes, in sixtieths of the box. */
  sizes: number[];
  turns: number[];
}

/** Put the toys one by one into two boxes, then say what half is. Answer: star box `+` heart box `=` number said. */
export interface ToyDealGame extends GameBase {
  game: "toy-deal";
  total: number;
  toy: string;
  look: "spots" | "heap" | "shut";
  places: [number[], number[]];
}

/** Fill the second plate with the other half of the snacks. Answer: the snacks put on that plate. */
export interface MissingPlateGame extends GameBase {
  game: "missing-plate";
  total: number;
  snack: string;
  look: "spots" | "heap" | "lid";
  places: [number[], number[]];
}

/** Put knife lines on the food to make equal shares. Answer: the share sizes, biggest first, `+`-joined. */
export interface LineCutterGame extends GameBase {
  game: "line-cutter";
  mode: "squares" | "plain" | "steps";
  food: "sandwich" | "pizza";
  shares: number;
  /** Size of each column of the sandwich, or each equal step round the pizza. */
  heights: number[];
}

/** One line on the cut food is wrong: move it until all shares are equal. Answer: the share sizes, biggest first, `+`-joined. */
export interface WobblyCutGame extends GameBase {
  game: "wobbly-cut";
  food: "bar" | "sandwich" | "pizza";
  shares: number;
  /** Places along the food. */
  length: number;
  /** Where the lines start; line `p` follows `p` places. */
  cuts: number[];
}

/** Sort square cakes by the name of their shares. Answer: one `h`, `t`, `q` or `n` per cake, in tray order. */
export interface ShareSortGame extends GameBase {
  game: "share-sort";
  bins: ("h" | "t" | "q" | "n")[];
  /** Whether every cake shows a 6 x 6 grid of little squares. */
  grid: boolean;
  /** Each cake: the outlines of its shares, in a 120 x 120 square. */
  cakes: [number, number][][][];
}

/** Stamp each loaf with a cutter. Answer: per loaf, the cutter's piece count then `e` or `u`, `+`-joined. */
export interface CutterPickGame extends GameBase {
  game: "cutter-pick";
  cols: number;
  rows: number;
  /** Each cutter: the piece that every square falls in, row by row. */
  cutters: number[][];
  loaves: number;
}

/** Turn a picture and a fraction card and call match or not; then write the left-over picture's fraction. Answer: `n/d`, or the wrong call `bad-*`. */
export interface FlipPairGame extends GameBase {
  game: "flip-pair";
  pics: { shape: "circle" | "bar" | "square"; parts: number; on: number[]; cuts?: number[] }[];
  cards: number[];
  words: boolean;
}

/** Build the fraction of the coloured piece from digit tiles and pick its words. Answer: `n/d`, or `bad-words`. */
export interface SignWriteGame extends GameBase {
  game: "sign-write";
  pieces: { pts?: [number, number][]; arc?: [number, number] }[];
  on: number;
  digits: number[];
  captions: boolean;
}

/** Add or take off slices until the plate matches the order. Answer: `plate:slices`, plus `:quarters` when named. */
export interface SliceFixGame extends GameBase {
  game: "slice-fix";
  ticket: "digits" | "words" | "leave";
  k: number;
  plates: SlicePlate[];
  start: { plate: PlateId; on: number[] };
  naming: boolean;
}

/** Paint quarters of a tiled door, then build the fraction painted. Answer: `door:painted:top/bottom`. */
export interface DoorPaintGame extends GameBase {
  game: "door-paint";
  ticket: "paint";
  k: 3;
  doors: Door[];
}

/** Add quarter strips until they are as long as the half strips. Answer: `<quarters added>q`. */
export interface StripStackGame extends GameBase, StripStackPayload {
  game: "strip-stack";
}

/** Choose the coins the swap machine gives back for the same amount. Answer: `<halves>h<quarters>q`. */
export interface CoinSwapGame extends GameBase, CoinSwapPayload {
  game: "coin-swap";
}

/** Sort baskets of toys into fair halves or one left over. Answer: per basket the half, or `x`, `-`-joined. */
export interface PairOffGame extends GameBase, PairOffPayload {
  game: "pair-off";
}

/** Ring the Groups: ring equal groups for half, then a quarter, of one set. Answer: see `ringGroups.ts`. */
export interface RingGroupsGame extends GameBase, RingGroupsPayload {
  game: "ring-groups";
}

/** Stack the ordered fraction of a pile of sugar cubes. Answer: the cubes in the tower. */
export interface BuildPartGame extends GameBase, BuildPartPayload {
  game: "build-part";
}

/** Name each stone a hopping frog lands on. Answer: the names in quarters, `-`-joined. */
export interface StoneNamesGame extends GameBase, StoneNamesPayload {
  game: "stone-names";
}

/** Put the missing signs on a boardwalk counted in halves or quarters. Answer: the signs in quarters, `-`-joined. */
export interface TrackLabelsGame extends GameBase, TrackLabelsPayload {
  game: "track-labels";
}

export type FractionGameScene =
  | TrackLabelsGame
  | StoneNamesGame
  | BuildPartGame
  | RingGroupsGame
  | CoinSwapGame
  | PairOffGame
  | StripStackGame
  | DoorPaintGame
  | SliceFixGame
  | SignWriteGame
  | FlipPairGame
  | CutterPickGame
  | ShareSortGame
  | WobblyCutGame
  | LineCutterGame
  | MissingPlateGame
  | ToyDealGame
  | PizzaBoxGame
  | QuarterFoldGame
  | HalfBasketsGame
  | FoldFlatGame
  | CakeCheckGame
  | PizzaChefGame
  | FairInspectorGame
  | FrogHopGame
  | CakeDuelGame
  | TreatCatchGame
  | ShareCrewGame
  | OrderTrainGame
  | BrickBuilderGame
  | OvenMachineGame
  | BalloonPopGame;
