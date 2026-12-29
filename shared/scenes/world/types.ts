import type { SceneBase } from "@learncoreskills/plugin-engine";

import type { GameSkin } from "../fractopia/games/types.js";
import type { DepotBlock, DepotCar } from "../../world-games/depottrain.js";
import type { RuleGoal, RuleKite } from "../../world-games/ownrule.js";
import type { Spot, SpotKind } from "../../world-games/balloons.js";
import type { Stop } from "../../world-games/ladybird.js";
import type { PostItem } from "../../world-games/flatpost.js";
import type { ToolAttr, ToolId, ToolJob, ToolThing } from "../../world-games/toolpairs.js";
import type { FlatShape, HuntItem, HuntWord, SolidShape } from "../../world-games/streethunt.js";
import type { TraceArt, TraceCard, TracePoint, TraceWord } from "../../world-games/traceshape.js";
import type { RampTurn, RampWord } from "../../world-games/slideramp.js";
import type { TrayThing, TrayWord } from "../../world-games/tilttray.js";
import type { TowerThing, TowerWord } from "../../world-games/towerup.js";
import type { FillPiece, FillWord } from "../../world-games/jigfill.js";
import type { GlassPiece, GlassWord } from "../../world-games/seaglass.js";
import type { JoinShape, JoinWord, Point } from "../../world-games/slidejoin.js";
import type { Exhibit, SolidName } from "../../world-games/nametags.js";
import type { HoopId, HoopShape } from "../../world-games/hoops.js";
import type { ShadowWall } from "../../world-games/oddshadow.js";
import type { RopeKind, RopePiece } from "../../world-games/shaperopes.js";
import type { Stone } from "../../world-games/shapestones.js";

// World mini-games: one scene type (`world-game`), nine mechanics. Like the Fractopia games, the activity's
// generator rolls the numbers and the game answers inside the scene with one string equal to `correctId`.

/** How a country looks. Extends the Fractopia skin with the world's own props. */
export interface WorldSkin extends GameSkin {
  /** The world (topic) id: `ns`, `tim`, `mon`, `pv` ... */
  world: string;
  /** How answer bubbles are dressed in this country. */
  style: "balloon" | "sign" | "bell" | "coin" | "bubble" | "crystal";
  /** What carries the order game's cards (a train, a boat, a rocket ...). */
  vehicle: string;
}

export interface Choice {
  id: string;
  label: string;
}

/** A picture shown above (or instead of) the answers. */
export type Picture =
  | { kind: "dots"; count: number; emoji?: string; /** 5 lays the counters out in a ten-frame. */ per?: number }
  | { kind: "coins"; values: number[]; symbol?: string }
  | { kind: "clock"; h: number; m: number }
  | { kind: "line"; ticks: { label: string }[]; marker: number }
  | { kind: "text"; text: string }
  | { kind: "row"; items: string[]; flagAt?: number }
  | { kind: "temp"; min: number; max: number; value: number }
  /** Base-ten blocks: thousand cubes, hundred flats, ten rods and one cubes. */
  | { kind: "blocks"; th: number; h: number; t: number; o: number }
  /** A growing tile pattern: one row per step, labelled 1, 2, 3 …, with `steps[i]` tiles in step i + 1. */
  | { kind: "stairs"; steps: number[]; emoji?: string };

interface GameBase extends SceneBase {
  type: "world-game";
  game: WorldGameKind;
  skin: WorldSkin;
  /** Translated words the game shows (button names, banner), supplied by the activity's strings. */
  ui: Record<string, string>;
}

/** Dance Partners: put dancers two by two on the spots. Answer: `right`, or the name of the slip. */
export interface DancePairsGame extends GameBase {
  game: "dancepairs";
  mode: "judge" | "count" | "build";
  n: number;
  pairs: number;
  left: number;
  face: string;
  nudge: number[];
  words: Record<"floor" | "waiting" | "dancer" | "spot" | "place" | "yesAlone" | "noAlone" | "howMany" | "pairsName" | "anyAlone" | "yes" | "no" | "total" | "totalName" | "check" | "cardPairs" | "cardAlone" | "card", string>;
  ariaLabel: string;
}

/** Gem doors: send each number stone to the pairs cave or the one-left cave. Answer: `7=odd,4=even`. */
export interface GemDoorsGame extends GameBase {
  game: "gemdoors";
  numbers: number[];
  /** Whether each stone also shows that many gems. */
  gems: boolean;
  words: Record<"stone" | "gems" | "waiting" | "even" | "odd" | "inside" | "back" | "all", string>;
  ariaLabel: string;
}

/** The Lonely Sock: load by load, predict whether a sock will be left alone, then wash to see. Answer: one `e` or `o` per load. */
export interface LonelySockGame extends GameBase {
  game: "lonelysock";
  mode: "see" | "num";
  loads: { n: number; spots: number[] }[];
  words: Record<"washer" | "load" | "of" | "socks" | "pairs" | "alone" | "wash" | "next" | "right" | "look", string>;
  ariaLabel: string;
}

/** Fix the Pairs: give every creature a partner. Answer: `right`, or the name of the slip. */
export interface FixPairsGame extends GameBase {
  game: "fixpairs";
  mode: "tidy" | "goal" | "shift";
  n: number;
  want: number;
  more: boolean;
  gap: number;
  face: string;
  words: Record<"group" | "creature" | "partner" | "stepLeft" | "stepFix" | "stepCount" | "stepGoal" | "stepMore" | "stepSame" | "yes" | "no" | "next" | "add" | "remove" | "pairsName" | "check", string>;
  ariaLabel: string;
}

export type WorldGameKind = "weeksong" | "teddystones" |"roborun" | "notedrive" | "mapgap" |"dancemaker" |"towercopy" |"copyshelf" |"factfish" | "factcrates" | "tentray" |"ferry" | "shellpop" | "signboard" |"storylines" |"hands" |"sketch" |"skygate" |"signbridge" | "tidecrabs" |"nibbles" | "lonelysock" |"gemdoors" | "fixpairs" |"dancepairs" |"signfix" | "racejudge" | "ducksigns" |"paintboats" | "twohands" |"beatfish" |"crownfix" | "splitstick" | "turtleraft" | "crocmouth" |"trackfix" |"cardgap" |"cardline" |"rocket" |"leafducks" |"marblebag" | "frogback" | "onestone" |"nextdoor" | "bubbletrail" |"feedbowl" | "leaveboat" | "picnic" |"morechute" |"makefair" | "zerogate" | "numberhunt" | "numbertag" | "creektwins" |"pairup" | "emptybasket" |"trickyrows" | "numtrace" | "teenwrite" | "hopchant" | "tensstairs" |"stillsame" |"cottagesort" |"pick" |"sort" | "order" | "keypad" | "tray" | "clock" | "hop" | "duel" | "catch" | "beads" | "ashore" | "coconutraft" |"jobdocks" | "wordwagons" | "gatesorter" | "startline" | "lengthladder" | "echo" | "spellshape" | "shapecart" | "turnfit" | "trirepair" | "splitter" | "solidbag" | "labelfix" | "pencopy" | "roadsort" | "pathbuild" | "rulerbridge" | "stringtight" |"solidrain" |"tidehoops" |"rowseven" | "fibfinder" | "growtiles" | "tileorder" | "mysteryhoops" | "carrollcabin" | "hooplasso" | "ownrule" |"frogpond" | "fib" | "batcave" | "harbourscale" | "tipcall" |"bridges" | "mixup" | "caravan" | "tellflash" |"shutter" | "sealswim" | "stage" | "toyroom" | "coinbelt" | "namemoney" | "coinswap" | "coinrace" | "coinshelf"
  | "wordbaskets" | "balldrop" |"barrel" | "shopkeeper" | "coinshop" | "coinpairs" |"couple" | "lights" | "mend" | "splice" | "rewind" | "parade" | "blockparade" | "orderfill" |"gift" | "stamp" | "dub" | "lantern" | "critters" | "toybins" | "laundry" | "gate" | "signs" | "pens" | "tidycart" | "shoepairs" | "graphgarden" | "jarguess" | "scoop" | "twinrockets" | "doublelanes" | "foldflag" | "fairtrucks" | "zoomflash" | "pitpairs" | "dicejump" | "tenrally" | "tankframes" | "mirrordomino" | "undodoubler" | "neardetective" | "doublebays" | "towerclimb" | "factgarage" | "gridcruise" | "liftmove" | "leaps" | "hopsplit" | "backhop" | "cratecrack" | "tenstwin" |"gobbler" | "shapebingo" | "sorterbox" | "marchgate" | "shapeposter" | "shaperopes" | "shapestones" | "oddshadow" | "walksides" | "pensticks" | "balloons" | "hoops" | "ladybird" | "nametags" | "solidflip" | "toolpairs" | "solidpond" | "flatpost" | "slideramp" | "tilttray" | "towerup" | "jigfill" | "seaglass" | "slidejoin" | "traceshape" | "streethunt" | "seesaw" | "springpads" | "windy" | "tipjug" | "cupmatch" | "zoomtool" | "fitmiddle" | "parcelparade" | "sizetrain" | "coinfree" | "robotcount" | "fruitbasket" | "towerframe" | "lasttag" |"touchonce" | "dotsnap" | "fireflyflash" | "tenflash" | "shellflash" | "bridgehop" | "teentrain" | "dealout" | "fairstamp" | "partybags" | "tagbaskets" | "evenup" | "saytray" | "showhow" | "partycups" | "kitcheck" | "bridge" | "wontfit" | "spotlight" | "timewords" | "skydial" | "sunmoon" | "calcorner" | "daydoors" | "howlong" | "dunerace" | "daystones" | "tornpage" | "keychest" | "depottrain" | "tunnelwagon" | "prints" | "stepdial" | "cluelineup" | "willitfit" | "helperstick" | "cubecount" | "cubepath" | "mindgap" | "clipguess" | "bigunit" | "balancesay" | "mysteryparcel" | "weighoff" | "cubebalance" | "pourshow" | "bottlestory" | "fibfact";

/** A doorway or a piece of furniture in Will It Fit?; `size` and `left` are percentages of the picture. */
export interface WillItFitPlace {
  id: string;
  kind: "door" | "thing";
  name: string;
  icon: string;
  /** Drawn in place of the icon. */
  art?: "table" | "chest";
  color: "red" | "blue" | "green" | "wood" | "purple";
  size: number;
  left: number;
}

/** Will It Fit?: copy a length with string and try it elsewhere. Answer: one `y` (fits) or `n` per place. */
export interface WillItFitGame extends GameBase {
  game: "willitfit";
  source: WillItFitPlace;
  places: WillItFitPlace[];
  /** The longest the string can be pulled. */
  max: number;
  words: Record<"string" | "hold" | "short" | "long" | "held" | "fits" | "big" | "walk" | "past" | "before", string>;
}

/** Pick a Helper: find the stick that proves which of two far-apart things is longer. Answer: `thing|same:colour`. */
export interface HelperStickGame extends GameBase {
  game: "helperstick";
  things: import("../../world-games/helperstick.js").HelperThing[];
  sticks: import("../../world-games/helperstick.js").HelperStick[];
  /** Whether "same length" is offered. */
  same: boolean;
  words: Record<
    "places" | "rack" | "question" | "answer" | "same" | "proofq" | "proof" | "empty" | "past" | "before" | "level",
    string
  >;
}

/** A piece of cargo in the Clue Lineup; `size` is its length as a percentage. */
export interface CluePiece {
  id: string;
  kind: "ribbon" | "rope" | "stick";
  hue: "red" | "blue" | "green" | "yellow" | "purple";
  name: string;
  size: number;
}

/** Clue Lineup: order three lengths from clue sentences. Answer: the item ids in order, `,`-joined. */
export interface ClueLineupGame extends GameBase {
  game: "cluelineup";
  items: CluePiece[];
  /** Each card says `a` is longer or shorter than `b`; `pictures` shows the pair lined up (tier 1 only). */
  cards: { id: string; a: string; b: string; word: "long" | "short"; text: string; pictures: CluePiece[] }[];
  dir: "long" | "short";
  /** The words at the first and last end of the line. */
  signs: string[];
  words: Record<"cards" | "line" | "cargo" | "spot", string>;
}

/** Pick the Key: build the sum that finds the hidden number. Answer: that sum, such as `15+7=22` (`*` times, `/` divide). */
export interface KeyChestGame extends GameBase {
  game: "keychest";
  /** The number sentence on the lock, with `?` for the hidden number. */
  tokens: string[];
  /** The two numbers in view, in the order of their tiles. */
  knowns: number[];
  /** Part-whole picture: the whole over its parts. */
  bar: { whole: string; parts: string[] };
  /** Whether the part-whole picture is shown, shown on request, or left out. */
  bars: "show" | "peek" | "none";
  times: boolean;
  place: "chest" | "door";
  prize: string;
  words: Record<"how" | "lock" | "sum" | "numbers" | "number" | "keys" | "plus" | "minus" | "times" | "divide" | "pad" | "empty" | "show" | "hide" | "picture", string>;
}

/** Sun Moon Sort: move each picture into its basket. Answer: `card=basket` for every card, `,`-joined. */
export interface SunMoonGame extends GameBase {
  game: "sunmoon";
  cards: { id: string; pic: string; text: string; at: "morning" | "day" | "midday" | "evening" | "night" }[];
  baskets: { id: "morning" | "day" | "midday" | "evening" | "night"; name: string }[];
  words: Record<"lang" | "how" | "then" | "basket" | "moved", string>;
}

/** Three Day Doors: hear each picture's sentence and put it through a door. Answer: `id=door`, `,`-joined in card order. */
export interface DayDoorsGame extends GameBase {
  game: "daydoors";
  cards: { id: string; pic: string; name: string; lines: string[] }[];
  doors: { id: "yesterday" | "today" | "tomorrow"; name: string }[];
  words: Record<"lang" | "how" | "then" | "door" | "moved" | "hear" | "tray", string>;
}

/** Which Takes Longer?: watch or predict two activities (answer: one card id), or compare cards with the star activity (answer: `id=side`, `,`-joined). */
export interface HowLongGame extends GameBase {
  game: "howlong";
  mode: "watch" | "think" | "sort";
  star?: { id: string; pic: string; name: string };
  cards: { id: string; pic: string; name: string; friend?: string; run?: number }[];
  sides: { id: "short" | "long"; name: string }[];
  words: Record<"go" | "again" | "watching" | "hidden" | "which" | "star" | "moved" | "tray" | "how" | "then" | "lane", string>;
}

/** Dune timer race: pick a friend (answer: id), flag friends (ids `+`-joined, or `none`), or pick a sand timer (answer: id). */
export interface DuneRaceGame extends GameBase {
  game: "dunerace";
  mode: "racer" | "flags" | "timer";
  goal: "done" | "going" | "one" | "both" | "neither";
  timers: { id: string; pic: string; name: string; size: number }[];
  racers: { id: string; pic: string; name: string; size: number; friend: string }[];
  words: Record<"sand" | "lasts" | "flip" | "flag" | "done" | "busy" | "howRacer" | "howFlags" | "howTimer", string>;
}

/** Day Stepping Stones: put the day names on the empty stones. Answer: the seven day ids along the path, `,`-joined. */
export interface DayStonesGame extends GameBase {
  game: "daystones";
  /** One entry per stone: the day already there; `id` and `name` are blank for an empty stone. */
  path: { id: string; name: string }[];
  tiles: { id: string; name: string }[];
  friend: string;
  goal: string;
  words: Record<"how" | "then" | "take" | "tray" | "stone" | "moved" | "lang" | "start" | "end", string>;
}

/** Torn Calendar Page: stick a day scrap in every hole. Answer: the scrap ids in hole order (left to right), `,`-joined. */
export interface TornPageGame extends GameBase {
  game: "tornpage";
  /** The calendar strip, left to right; `id` and `name` are blank for a hole. */
  pages: { id: string; name: string }[];
  scraps: { id: string; name: string }[];
  words: Record<"how" | "then" | "back" | "hole" | "page" | "tray" | "moved" | "lang", string>;
}

/** Catch the Week Song: catch the next day each time. Answer: the six day ids, `|`-joined, cut at the first wrong one. */
export interface WeekSongGame extends GameBase {
  game: "weeksong";
  /** The first day of the song, already sung. */
  start: { id: string; name: string };
  /** The falling notes, one group for each of the six days that follow. */
  waves: { id: string; name: string }[][];
  /** True when caught days are hidden until the answer is checked. */
  hide: boolean;
  friend: string;
  words: Record<"how" | "first" | "line" | "gap" | "hidden" | "sky" | "hear" | "caught" | "lang", string>;
}

/** Calendar Corner: name each sticker's day seen from today. Answer: `ring=<cell>` (only when `ring` is -1), then `id=word`, `,`-joined. */
export interface CalCornerGame extends GameBase {
  game: "calcorner";
  dates: number[];
  heads: string[];
  ring: number;
  stickers: { id: string; pic: string; cell: number; name: string; clue: string; says: Record<"yesterday" | "today" | "tomorrow" | "other", string> }[];
  choices: { id: "yesterday" | "today" | "tomorrow" | "other"; name: string }[];
  words: Record<"lang" | "day" | "ringed" | "listen" | "when" | "tapDay" | "calendar", string>;
}

/** Turn the Sky Dial: turn the sky to the part of day of each card. Answer: one setting id per card, `,`-joined. */
export interface SkyDialGame extends GameBase {
  game: "skydial";
  cards: { id: string; pic: string; text: string }[];
  settings: { id: "morning" | "day" | "evening" | "night"; name: string }[];
  words: Record<"lang" | "card" | "dial" | "left" | "right" | "set" | "back" | "hear" | "closed" | "done", string>;
}

/** Party Table: give one cup to each child, then say if there is enough. Answer `same`, `left[:N]`, `short[:N]` or a slip. */
export interface PartyCupsGame extends GameBase {
  game: "partycups";
  guests: { x: number; y: number; face: string; has: boolean }[];
  cups: number;
  round: boolean;
  amounts: number[];
  words: Record<"table" | "tray" | "cup" | "child" | "noCup" | "oneCup" | "twoCups" | "empty" | "ask" | "same" | "left" | "short" | "howLeft" | "howShort", string>;
}

/** Kit Check: compare two amounts and set the dial. Answer `same`, `short:N` or `extra:N`. */
export interface KitCheckGame extends GameBase {
  game: "kitcheck";
  sides: { who: "children" | "things"; count: number; cells: { at: number; emoji: string }[]; emoji: string; label: string }[];
  /** `art` is the position's picture: one column of emoji per child left without or thing left over, or a tick. */
  dial: { id: string; label: string; art: string[][] }[];
  /** Pictures sit unevenly in their cells, so they are harder to line up by eye. */
  messy: boolean;
  words: Record<"dial" | "send" | "pairs" | "lang", string>;
}

/** Show Me How: touch each thing once, say what you counted, say if Fox is right. Answer `yes:N`, `no:N` or a slip. */
export interface ShowHowGame extends GameBase {
  game: "showhow";
  pieces: { x: number; y: number; emoji: string; name: string; target: boolean }[];
  numbered: boolean;
  rack: number[];
  words: Record<"lang" | "board" | "owl" | "start" | "ask" | "done" | "again" | "counted" | "yes" | "no" | "touched", string>;
}

/** Say It with Words: fill your bag until the speech bubbles are true. Answer: how many keys are in the bag. */
export interface SayTrayGame extends GameBase {
  game: "saytray";
  friends: { id: "fox" | "owl"; name: string; face: string; size: "big" | "mid" | "small"; cells: number[] }[];
  bubbles: { who: "me" | "fox" | "owl"; name: string; face: string; text: string }[];
  spread: boolean;
  words: { talk: string; bag: string; out: string; key: string; add: string; done: string; lang: string };
}

/** Even up the pieces: say who has more, then make both piles equal. Answer `word:mine,owl` (e.g. `more:4,4`). */
export interface EvenUpGame extends GameBase {
  game: "evenup";
  /** `box`: only my pile changes, with spare pieces. `give`: pieces go across. */
  mode: "box" | "give";
  scattered: boolean;
  sides: { who: "me" | "friend"; name: string; face: string; pieces: { size: "big" | "mid" | "small"; cell: number }[] }[];
  cards: { id: string; name: string }[];
  words: { say: string; piece: string; add: string; done: string; lang: string };
}

/** Ladybird Stop: name the part under each dot the ladybird stops at. Answer: the verdict on the names (`right`). */
export interface LadybirdGame extends GameBase {
  game: "ladybird";
  shape: string;
  /** The outline, on a 100 by 100 board. */
  path: string;
  stops: Stop[];
  buttons: { kind: SpotKind; label: string }[];
  words: Record<"board" | "stop" | "of" | "done" | "undo" | "ready" | "miss", string>;
}

/** Corner Pop: pop the balloons tied to the corners of a shape. Answer: the verdict on what was popped (`corners`). */
export interface BalloonsGame extends GameBase {
  game: "balloons";
  shape: string;
  /** The outline, on a 100 by 100 board. */
  path: string;
  spots: Spot[];
  words: Record<"board" | "balloon" | "popped" | "back" | "count" | "done", string>;
}

/** Pointy or Round Hoops: sort drawn shapes into hoops. Answer: the verdict on the sorting (`ok`). */
export interface HoopsGame extends GameBase {
  game: "hoops";
  shapes: HoopShape[];
  /** True when the two hoops overlap and there is a middle part. */
  overlap: boolean;
  hoops: { id: HoopId; name: string }[];
  words: Record<"shape" | "tray" | "picked" | "moved" | "board" | "done", string>;
}

/** Turtle Pens: lay sticks from post to post to close a pen with `n` sides. Answer: the verdict on the pen (`pen`). */
export interface PenSticksGame extends GameBase {
  game: "pensticks";
  size: number;
  n: number;
  turtle: [number, number];
  /** One pen that works, as posts in order; not shown. */
  solution: number[];
  words: Record<"sign" | "board" | "post" | "turtle" | "between" | "and" | "done" | "laid" | "removed" | "closed" | "clash" | "used" | "straight" | "over" | "start", string>;
}

/** Odd Shadow Out: on each wall tap the shadow with another shape. Answer: `s<index>` per wall, `.`-joined. */
export interface OddShadowGame extends GameBase {
  game: "oddshadow";
  walls: ShadowWall[];
  words: Record<"wall" | "shadow" | "found" | "partner" | `d.${RopeKind}` | `c.${number}`, string>;
}

/** Crab Walk: walk round a shape side by side, then tap how many sides. Answer: the number. */
export interface WalkSidesGame extends GameBase {
  game: "walksides";
  /** The corners of the shape, in order, on a beach that spans -62..62. */
  points: [number, number][];
  /** The corner with the flag, where the walk starts. */
  start: number;
  /** The waves wash the paint off all but the last walked side. */
  washes: boolean;
  choices: number[];
  words: Record<"shape" | "one" | "other" | "next" | "again" | "choose" | "how" | "walked" | "home" | "near", string>;
}

/** Same Shape Ropes: tie each boat to the post with the same shape. Answer: the post of each boat, `.`-joined. */
export interface ShapeRopesGame extends GameBase {
  game: "shaperopes";
  boats: RopePiece[];
  posts: RopePiece[];
  words: Record<
    | "how" | "boats" | "posts" | "boat" | "post" | "tied" | "picked"
    | `d.${RopeKind}`
    | `c.${number}`,
    string
  >;
}

/** Stepping Stone Trail: hop across the river on stones with the sign's shape. Answer: `across`. */
export interface ShapeStonesGame extends GameBase {
  game: "shapestones";
  sign: RopePiece;
  stones: Stone[];
  cols: number;
  rows: number;
  words: Record<
    | "how" | "sign" | "stone" | "row" | "place" | "here" | "far" | "splash" | "bank" | "home"
    | `d.${RopeKind}`
    | `c.${number}`,
    string
  >;
}

/** Shape Poster: take the named shape from the box and stamp different-looking poses of it. Answer: `poster`. */
export interface ShapePosterGame extends GameBase {
  game: "shapeposter";
  shape: "rect" | "hex";
  toys: MarchGateGame["marchers"];
  /** How many different pictures the poster needs. */
  frames: number;
  knobs: ("turn" | "long" | "big" | "trap")[];
  /** Per picture, how the shape is spoiled when it starts; empty when pictures start whole. */
  wonks: number[];
  words: Record<
    | "box" | "toy" | "how" | "howBox" | "yours" | "poster" | "frame" | "empty" | "stamp" | "same" | "stamped" | "still"
    | "knob.turn" | "knob.long" | "knob.big" | "knob.trap"
    | `d.${MarchGateGame["marchers"][number]["kind"]}`,
    string
  >;
}

/** Shape Sorter Box: drop each toy through the lid that carries its name; other shapes go in the basket. */
export interface SorterBoxGame extends GameBase {
  game: "sorterbox";
  toys: GobblerGame["pieces"];
  /** The named lids, left to right. */
  lids: ("circle" | "triangle" | "square")[];
  basket: boolean;
  words: Record<
    | "toys" | "box" | "lid" | "toy" | "hear" | "lang" | "how" | "inside"
    | "hole.circle" | "hole.triangle" | "hole.square" | "hole.basket"
    | "d.circle" | "d.triangle" | "d.square" | "d.oval" | "d.rectangle" | "d.rhombus",
    string
  >;
}

/** Rectangle Gate: send each marching shape through its named gate or back. Answer: the ways taken, `.`-joined. */
export interface MarchGateGame extends GameBase {
  game: "marchgate";
  marchers: {
    id: string;
    kind: "rect" | "square" | "hex" | "bentHex" | "triangle" | "circle" | "oval" | "trapezoid" | "slant" | "pentagon" | "seven" | "gapRect" | "gapHex" | "pill" | "arch";
    d: string;
    angle: number;
    colour: number;
  }[];
  /** The open gates, left to right. */
  gates: ("rect" | "hex")[];
  words: Record<
    | "how" | "how2" | "shape" | "left" | "gate.rect" | "gate.hex" | "back" | "hear" | "lang" | "through" | "line"
    | `d.${MarchGateGame["marchers"][number]["kind"]}`,
    string
  >;
}

/** Shape Bingo: stamp every square with the called shape, then name the shapes of the finished line. */
export interface ShapeBingoGame extends GameBase {
  game: "shapebingo";
  size: number;
  cells: GobblerGame["pieces"];
  /** The square that starts stamped. */
  free: number;
  /** The squares of the line the calls complete, in order. */
  line: number[];
  calls: ("circle" | "triangle" | "square")[];
  words: Record<
    | "card" | "caller" | "call" | "hear" | "lang" | "how" | "check" | "bingo" | "names" | "say" | "free" | "stamped"
    | "n.circle" | "n.triangle" | "n.square" | "d.circle" | "d.triangle" | "d.square" | "d.oval" | "d.rectangle" | "d.rhombus",
    string
  >;
}

/** Quick facts within 10: for each sign in turn, tap two numbered tyres that make its sum or its difference. */
export interface PitPairsGame extends GameBase {
  game: "pitpairs";
  tyres: number[];
  calls: { op: "+" | "−"; target: number }[];
  /** Counting dots on the tyres. */
  dots: boolean;
  words: Record<"tyre" | "used" | "lane" | "signs" | "sign" | "plus" | "minus" | "rulePlus" | "ruleMinus" | "next" | "done", string>;
}

/** Quick facts: answer a lap of flash cards on the number pad; each answer drives a car further. */
export interface ZoomFlashGame extends GameBase {
  game: "zoomflash";
  cards: { a: number; b: number; add: boolean }[];
  /** Counting dots on the card: always, on request, or never. */
  dots: "shown" | "peek" | "none";
  /** The largest number on the pad. */
  pad: number;
  words: Record<"card" | "of" | "plus" | "minus" | "answer" | "pad" | "peek" | "ready" | "laps" | "right" | "again", string>;
}

/** Halves: tap the pair of trucks that shares every crate equally, then say how many one truck holds. */
export interface FairTrucksGame extends GameBase {
  game: "fairtrucks";
  /** Crates in the depot, an even number. */
  total: number;
  /** The loads of each pair of trucks. */
  pairs: [number, number][];
  /** Crates per row in each truck. */
  widths: [number, number][];
  depotWidth: number;
  numerals: boolean;
  numbers: number;
  words: { depot: string; crates: string; pair: string; tap: string; closed: string; ask: string; numbers: string; count: string; halfOf: string; is: string };
}

/** Halves: move a bar until half of the stars are on each side, then say how many one side holds. */
export interface FoldFlagGame extends GameBase {
  game: "foldflag";
  /** Stars in each column of the flag, left to right. */
  cols: number[];
  numbers: number;
  tint: boolean;
  cover: boolean;
  words: Record<"flag" | "line" | "left" | "right" | "fold" | "move" | "ask" | "numbers" | "count" | "hidden" | "halfOf" | "is", string>;
}

/** Doubles: steer each sum car into the double or the other lane, then give every double's total. */
export interface DoubleLanesGame extends GameBase {
  game: "doublelanes";
  cards: { a: number; b: number; left: "both" | "dots" | "num"; right: "both" | "dots" | "num" }[];
  totals: number;
  words: { sort: string; ask: string; done: string; double: string; other: string; car: string; dots: string; total: string; totals: string; road: string };
}

/** Doubles: light the twin rocket like the first one, then say the total of both. */
export interface TwinRocketsGame extends GameBase {
  game: "twinrockets";
  count: number;
  lit: number[];
  spots: number;
  totals: number;
  cover: boolean;
  numeral: boolean;
  words: { first: string; twin: string; spot: string; ready: string; totals: string; total: string; closed: string; load: string; ask: string };
}

/** Grab about N: pour cars, stop on a guess, count them to check. */
export interface ScoopGame extends GameBase {
  game: "scoop";
  target: number;
  /** "About target" means low to high. */
  low: number;
  high: number;
  /** Cars in the comparison row; 0 = no row. */
  sample: number;
  /** Cars added at each tick of the pour, in turn. */
  clumps: number[];
  /** Where the 1st, 2nd … poured car lands. */
  spots: { cell: number; dx: number; dy: number }[];
  tickMs: number;
  /** Font size of a car. */
  size: number;
  words: Record<
    | "pour" | "stop" | "heap" | "lane" | "sample" | "car" | "counted" | "about" | "from" | "to"
    | "notEnough" | "tooMany" | "count" | "moreNext" | "lessNext" | "again" | "parked",
    string
  >;
}

/** Guess the jar: look at the pellets, guess "about how many", then count them to check. */
export interface JarGuessGame extends GameBase {
  game: "jarguess";
  pellets: { cell: number; dx: number; dy: number }[];
  choices: { id: string; label: string }[];
  /** Pellets in the sample jar to compare with; 0 = no sample jar. */
  reference: number;
  words: {
    look: string;
    again: string;
    closed: string;
    guess: string;
    lock: string;
    pellet: string;
    counted: string;
    mine: string;
    jar: string;
    sample: string;
  };
}

/** Picture Graph Garden: put fruit cards on a picture graph, then compare the rows. Answer: "fruit=count" per row, plus "top=fruit+fruit". */
export interface GraphGardenGame extends GameBase {
  game: "graphgarden";
  rows: { id: string; art: string; name: string; rowName: string }[];
  cards: { id: string; fruit: string }[];
  squares: number;
  ask: "more" | "most" | "fewest" | "moreThan" | "fewerThan";
  /** The fruit the others are compared with; "" when the question names none. */
  named: string;
  words: { heap: string; graph: string; square: string; answer: string };
}

/** Shoe Shop Pairs: put each thing with its partner, then say how many pairs. Answer: "id+id" pairs, plus "n=number". */
export interface ShoePairsGame extends GameBase {
  game: "shoepairs";
  things: { id: string; name: string; mate: string; kind?: "boot" | "slipper" | "sneaker" | "sandal"; colour?: "red" | "blue" | "yellow" | "green"; art?: string }[];
  numbers: number[];
  words: { shelf: string; boxes: string; open: string; howMany: string; number: string; empty: string; made: string };
}

/** Sort and Count: sort the cart into crates, hang a number on each, then tap the most/fewest crate. Answer: "crate=number" pairs, plus "top=crate". */
export interface TidyCartGame extends GameBase {
  game: "tidycart";
  crates: { id: string; art: string; name: string }[];
  things: { id: string; art: string; name: string; crate: string }[];
  tiles: number[];
  ask?: "most" | "fewest";
  words: { cart: string; put: string; count: string; again: string; shelf: string; tile: string; sign: string; counted: string; empty: string; question: string };
}

/** Pen Counters: hang a number tile on each pen, then line the pens up by size. Answer: "pen=number" pairs in line order. */
export interface PensGame extends GameBase {
  game: "pens";
  pens: { id: string; art: string; one: string; many: string; cells: number[]; size: number }[];
  tiles: number[];
  dir: "up" | "down";
  cols: number;
  words: { line: string; first: string; last: string; shelf: string; tile: string; sign: string; left: string; right: string; counted: string };
}

/** One animal in the sign painter's pen: its looks and its spoken name. */
export interface PenAnimalData {
  id: string;
  colour: string;
  ears: string;
  coat: string;
  hat: boolean;
  scarf: boolean;
  name: string;
}

/** Sign Painter: hang the `need` signs that fit every animal. Answer: the hung sign ids, sorted and joined by ",". */
export interface SignsGame extends GameBase {
  game: "signs";
  animals: PenAnimalData[];
  signs: { id: string; label: string }[];
  need: number;
  words: { pen: string; shelf: string; hooks: string; empty: string; down: string };
}

/** One survey critter of the odd-critter game: its looks and its spoken name. */
export interface CritterPiece {
  id: string;
  colour: string;
  size: string;
  spots: boolean;
  name: string;
}

/** Tap the one critter that does not match the others in one way. Answer: that critter's id. */
export interface CrittersGame extends GameBase {
  game: "critters";
  critters: CritterPiece[];
  words: { row: string };
}

/** One lantern colour or one sound of the lantern game: a picture, a spoken name and a pitch (0 = silent). */
export interface LanternPiece {
  id: string;
  emoji: string;
  name: string;
  tone: number;
}

/**
 * Read a row with a key: every item of `row` has a partner in `key` (colour = sound); the child taps the partner of each
 * item, in row order. Answer: the tapped pad ids in order, `,`-joined.
 */
export interface LanternGame extends GameBase {
  game: "lantern";
  row: LanternPiece[];
  key: { from: LanternPiece; to: LanternPiece }[];
  pads: LanternPiece[];
  /** Write each name under its picture (the youngest tier). */
  captions: boolean;
  words: { lane: string; key: string; means: string; pads: string; spot: string; listen: string };
}

/** Build a twin of a dance pattern with other pictures. Answer: picture ids joined by "." (or a slip's name). */
export interface DubGame extends GameBase {
  game: "dub";
  dance: { id: string; emoji: string; name: string }[];
  pictures: { id: string; emoji: string; name: string }[];
  check: { source: string; pieces: string[]; given: string[] };
  words: { twin: string; add: string; move: string; empty: string; stays: string };
}

/** Pop / tap the right answer. Answer: the option's id. `tiles` lays the options out in a row (used by "tap the 3rd"). */
export interface PickGame extends GameBase {
  game: "pick";
  options: Choice[];
  picture?: Picture;
  layout?: "bubbles" | "tiles";
  /** Shown before the tiles (a flag at the start of a row). */
  lead?: string;
}

/** Tap a card, then tap the bin it belongs in. Answer: `item=bin` pairs in item order, `,`-joined. */
export interface SortGame extends GameBase {
  game: "sort";
  items: Choice[];
  bins: (Choice & { icon?: string })[];
}

/** Put the cards in order, one tap at a time. Answer: the ids in the chosen order, `,`-joined. */
export interface OrderGame extends GameBase {
  game: "order";
  items: Choice[];
  dir: "asc" | "desc";
}

/** A picture strip with one picture in the wrong place: move it. Answer: the ids of the new strip, `,`-joined. */
export interface MixupGame extends GameBase {
  game: "mixup";
  frames: { id: string; pic: string; label: string }[];
  words: { strip: string; here: string; first: string; next: string; last: string; pick: string; place: string; check: string };
}

/** A camel's path through a routine: put a picture card in the glowing stop. Answer: the card id. */
export interface CaravanGame extends GameBase {
  game: "caravan";
  stops: { id: string; word: string; pic?: string; label?: string }[];
  glow: number;
  cards: { id: string; pic: string; label: string }[];
  words: { path: string; cards: string; hidden: string; glow: string; tip: string; check: string };
}

/** Type a number on the keypad. Answer: the typed text. */
export interface KeypadGame extends GameBase {
  game: "keypad";
  /** The sum or sentence on the display, e.g. `3 + ?`. */
  expr: string;
  /** An optional picture above the screen (the tile stairs of a growing pattern). */
  picture?: Picture;
  prefix?: string;
  suffix?: string;
  allowNeg: boolean;
  allowDot: boolean;
  maxLen: number;
}

/** Put pieces on a tray. Answer: the pieces' values, biggest first, `,`-joined. */
export interface TrayGame extends GameBase {
  game: "tray";
  pieces: { id: string; label: string; value: number; emoji?: string }[];
  target: number;
  /** Show the running total while the child fills the tray. */
  showTotal: boolean;
  /** Most pieces the tray holds. */
  cap: number;
  /** The word after the total (`¢`, `coins`). */
  unit?: string;
}

/** Set a clock. Answer: `h:mm`, hour 1-12. */
export interface ClockGame extends GameBase {
  game: "clock";
  /** The time to set, as text. */
  ask: string;
  /** Minutes jump by this much. */
  step: number;
  /** Where the hands start. */
  startH: number;
  startM: number;
}

/** A hopper on a number line. Tap the tick to hop to. Answer: the tick's id. */
export interface HopGame extends GameBase {
  game: "hop";
  ticks: Choice[];
  /** An optional picture above the line (a jar of buttons to estimate). */
  picture?: Picture;
  /** Index of the tick the hopper starts on. */
  start: number;
}

/** Two cards: tap the one that wins. Answer: `a` | `b` | `eq`. */
export interface DuelGame extends GameBase {
  game: "duel";
  a: { label: string; picture?: Picture };
  b: { label: string; picture?: Picture };
  ask: "bigger" | "smaller";
  allowEqual: boolean;
}

/** Things float by; catch every one that matches. Answer: the caught ids, sorted, `,`-joined. */
export interface CatchGame extends GameBase {
  game: "catch";
  target: string;
  items: Choice[];
}

/** One bead on a string or in the bowl. `name` is its spoken name. */
export interface BeadPiece {
  id: string;
  color: string;
  shape: string;
  size: string;
  name: string;
}

/** Try parcels at a gate and sort them. Answer: `p1=small,p2=big,…` in parcel order. */
export interface GateSorterGame extends GameBase {
  game: "gatesorter";
  /** The opening; a missing limit does not count. */
  gate: { kind: "hole" | "bridge" | "wagon" | "flat"; w?: number; h?: number };
  parcels: { id: string; w: number; h: number }[];
  bins: { id: string; label: string }[];
  words: { gate: string; parcel: string; queue: string; try: string; turn: string; send: string; back: string; passes: string; bumps: string };
}

/** Bring a story's animals from the sea, then tap how many are on the beach. Answer: `<ok|few|many|mix|other>-<total>`. */
export interface AshoreGame extends GameBase {
  game: "ashore";
  /** Ducks already on the sand when the story starts. */
  start: number;
  /** How many of each animal the story brings. */
  need: Partial<Record<"duck" | "turtle" | "crab", number>>;
  /** The swimming animals, one entry each. */
  sea: ("duck" | "turtle" | "crab")[];
  animals: Record<"duck" | "turtle" | "crab", { emoji: string; name: string }>;
  /** Everyone on the sand is under the umbrella until the answer is checked. */
  hidden: boolean;
  /** The biggest number button. */
  max: number;
  words: { sea: string; sand: string; umbrella: string; how: string; count: string; hear: string; lang: string };
}

/** Push whole piles of coconuts onto one raft, then tap how many it carries. Answer: the number. */
export interface CoconutRaftGame extends GameBase {
  game: "coconutraft";
  /** The pile on each of the two islands. */
  islands: number[];
  /** How the raft shows its load: two bunches, one heap, or a closed hold with number flags. */
  stage: "bunches" | "heap" | "hold";
  /** The biggest number button. */
  max: number;
  words: {
    island1: string;
    island2: string;
    push1: string;
    push2: string;
    push: string;
    raft: string;
    hold: string;
    flag: string;
    nut: string;
    nuts: string;
    how: string;
    count: string;
    hear: string;
    lang: string;
  };
}

/** Thread the next beads of a pattern. Answer: the threaded bead ids in order, `,`-joined. */
export interface BeadsGame extends GameBase {
  game: "beads";
  shown: BeadPiece[];
  bowl: BeadPiece[];
  /** How many beads to thread. */
  slots: number;
  words: { string: string; bowl: string; spot: string };
}

/** Robot Skips a Number: the words the robot says, and the numbers offered at each place it can be stopped. */
export interface RobotCountGame extends GameBase {
  game: "robotcount";
  said: { n: number; word: string }[];
  choices: number[][];
  trail: boolean;
  words: Record<"lang" | "next" | "oops" | "hear" | "again" | "back" | "ask" | "stones", string>;
}

/** Fruit Basket Count: piles of fruit to move into the basket one by one, then the numbers to choose from. */
export interface FruitBasketGame extends GameBase {
  game: "fruitbasket";
  piles: { spot: string; spotName: string; name: string; emoji: string; count: number }[];
  choices: number[];
  /** The number words the voice says, first to last. */
  counted: string[];
  voice: boolean;
  /** When a cloth hides the basket. */
  cover: "never" | "end" | "always";
  words: Record<"lang" | "put" | "inside" | "basket" | "covered" | "again" | "ask", string>;
}

/** Fill the Frame: light or darken ten windows, then name the other part. Answer `lit-card` or `lit-more-dark`. */
export interface TowerFrameGame extends GameBase {
  game: "towerframe";
  mode: "build" | "more" | "dark" | "off";
  /** The number on the sign. */
  value: number;
  words: Record<"sign" | "frame" | "window" | "lit" | "off" | "next" | "back" | "cards" | "blank" | "ask" | "isFive" | "moreDark", string>;
}

/** One pad of the echo game: a sound with a picture, a spoken name and a pitch. */
export interface EchoPiece {
  id: string;
  emoji: string;
  name: string;
  tone: number;
}

/** Harbour jobs: tap the measuring tool each job needs. Answer: the tool ids in job order, `,`-joined. */
/** Word Wagons: put each word tag on one of the two things of its wagon. Answer: the sides (0 left, 1 right) in tag order, joined by "-". */
export interface WordWagonsGame extends GameBase {
  game: "wordwagons";
  wagons: {
    things: {
      kind: "crate" | "balloon" | "rock" | "ribbon" | "log" | "bucket";
      size: number;
      length: number;
      water: boolean;
      name: string;
      facts: string[];
    }[];
    tags: { word: string; text: string }[];
  }[];
  words: { wagon: string; tags: string; lang: string; left: string; right: string };
}

export interface JobDocksGame extends GameBase {
  game: "jobdocks";
  jobs: { emoji: string; text: string }[];
  tools: { id: string; emoji: string; name: string }[];
  words: { tools: string; done: string; read: string; job: string; lang: string };
}

/** Skip-Count Hops: hop a frog across the creek in equal hops and chant each landing. Answer: `chant:<n>-<n>…` or `slip:<kind>`. */
export interface HopChantGame extends GameBase {
  game: "hopchant";
  /** Tap on numbered pads; tap blank pads then name them; or the same with the hop size left to work out. */
  mode: "tap" | "name" | "infer";
  step: number;
  start: number;
  hops: number;
  /** The chant shown before the first hop, ending on `start`. */
  given: number[];
  /** The numbers offered at each hop (empty in `tap` mode). */
  choices: number[][];
  words: { lang: string; track: string; pad: string; ahead: string; behind: string; frog: string; number: string; numbers: string; chant: string; ask: string; hopsLeft: string };
}

/** Tens Staircase: stack a staircase one ten-rod higher each step and chant the tens. Answer: `chant:<n>-<n>…`, `top:<n>` or `slip:<kind>`. */
export interface TensStairsGame extends GameBase {
  game: "tensstairs";
  /** Pick each step's number up to 100; the same from one sign to the flag, among all the tens; or build with no sign. */
  mode: "chant" | "on" | "find";
  /** Steps already standing. */
  built: number;
  /** The number to reach. */
  target: number;
  /** The signs offered for each new step (empty unless `chant`). */
  choices: number[][];
  /** All ten tens, mixed up (empty unless `on`). */
  board: number[];
  words: { lang: string; stairs: string; step: string; add: string; remove: string; done: string; number: string; numbers: string; ask: string; added: string; removed: string; goal: string };
}

/** Sand Writing: draw both digits of a teen number by hand, the ten first. Answer: `<verdict>:<number>`. */
export interface TeenWriteGame extends GameBase {
  game: "teenwrite";
  number: number;
  /** Trace grey digits, write beside a fish picture, or write from "ten and some more". */
  mode: "trace" | "fish" | "parts";
  /** The prompt, read aloud by the listen button. */
  ariaLabel: string;
  words: { lang: string; hear: string; pond: string; fish: string; box: string; keys: string; guide: string; down: string; up: string };
}

/** Play the next beats of a rhythm on the pads. Answer: the played pad ids in order, `,`-joined. */
export interface NumTraceGame extends GameBase {
  game: "numtrace";
  /** The number to write. */
  number: number;
  /** Trace with arrows, write over the grey shape, or count the fish and write from memory. */
  mode: "trace" | "alone" | "count";
  /** Boxes to write in, one digit each. Answer: `<verdict>:<number>`. */
  boxes: number;
  words: { pond: string; fish: string; box: string; row: string; column: string; star: string; model: string };
}

/** Toy Spotter: tap the toy (or two) in the place the clue names. Answer: the toy ids, sorted, joined by ",". */
export interface ToyRoomGame extends GameBase {
  game: "toyroom";
  count: number;
  stations: { id: string; name: string }[];
  toys: { id: string; emoji: string; name: string; at: string; rel: "in" | "on" | "under" | "next" }[];
  words: { room: string; hear: string; lang: string };
}

/** Word Baskets: put each toy's tag in the basket of its position word. Answer: `toy=rel` pairs in tag order, joined by ",". */
export interface WordBasketsGame extends GameBase {
  game: "wordbaskets";
  stations: { id: string; name: string }[];
  toys: { id: string; emoji: string; name: string; seen: string; at: string; rel: "in" | "on" | "under" | "next" }[];
  tags: string[];
  bins: { id: string; label: string }[];
  words: { room: string; tray: string; baskets: string; tag: string; hear: string; lang: string };
}

/** Ball Drop: put the ball in the place the request names. Answer: the spot id, or `red+blue` spot ids. */
export interface BallDropGame extends GameBase {
  game: "balldrop";
  stations: { id: string; spots: { id: string; rel: "in" | "on" | "under" | "next"; name: string }[] }[];
  balls: string[];
  words: { room: string; tray: string; hear: string; lang: string };
}

/** Move Match: a seal swims by a rock; tap the word for its way and the word for the rock. Answer: `way,rock`. */
export interface SealSwimGame extends GameBase {
  game: "sealswim";
  side: "left" | "right" | "top" | "bottom";
  /** One or two swims; positions 0..6 along the line through the rock. */
  legs: { from: number; to: number; facing: "left" | "right" }[];
  /** Which swim is asked about (0 or 1). */
  ask: number;
  /** Whether the start (a pale seal) and the path stay drawn; without motion they always do. */
  trail: boolean;
  shelves: { name: string; cards: { id: string; name: string }[] }[];
  words: { sea: string; again: string; rock: string; nose: string; first: string; then: string };
}

/** Robot's Honey Run: put the honey where the robot will stop. Answer: the verdict (`right`). */
export interface RoboRunGame extends GameBase {
  game: "roborun";
  /** The robot's square on a 5 by 5 board, and where it looks: 0 up, 1 right, 2 down, 3 left. */
  start: [number, number];
  heading: number;
  /** Each forward card shows one dot per step. */
  dots: boolean;
  cards: { kind: "forward" | "left" | "right"; n: number; text: string }[];
  words: Record<"board" | "cards" | "square" | "robot" | "honey" | "hear" | "ran" | "lang", string> & { looks: string[] };
  ariaLabel: string;
}

/** Drive the Robot: steer to Teddy with forward and turn presses that build a note. Answer: the verdict (`right`). */
export interface NoteDriveGame extends GameBase {
  game: "notedrive";
  /** Squares on a 5 by 5 garden; heading: 0 up, 1 right, 2 down, 3 left. */
  start: [number, number];
  heading: number;
  goal: [number, number];
  rocks: [number, number][];
  /** The robot moves at each press; otherwise it waits for the note. */
  live: boolean;
  words: Record<
    "board" | "robot" | "teddy" | "rock" | "row" | "column" | "forward" | "forwardBy" | "left" | "right" | "note" | "empty" | "hear" | "give" | "bump" | "given" | "lang",
    string
  > & { looks: string[] };
  ariaLabel: string;
}

/** Missing Map Step: pick the card that fills the gap in a route to the chest. Answer: the card id. */
export interface MapGapGame extends GameBase {
  game: "mapgap";
  /** Squares on a 5 by 5 map; heading: 0 up, 1 right, 2 down, 3 left. */
  start: [number, number];
  heading: number;
  chest: [number, number];
  route: ("f1" | "f2" | "f3" | "left" | "right")[];
  /** The place in the route that is hidden. */
  gap: number;
  /** Footprints show the steps before the gap. */
  prints: boolean;
  cards: { id: "f1" | "f2" | "f3" | "left" | "right"; name: string }[];
  words: Record<"board" | "teddy" | "chest" | "prints" | "row" | "column" | "route" | "step" | "gap" | "cards" | "walk" | "walked" | "lang", string> & {
    looks: string[];
  };
  ariaLabel: string;
}

/** Teddy's Stepping Stones: do each call of a route by hopping and turning. Answer: the verdict (`right`). */
export interface TeddyStonesGame extends GameBase {
  game: "teddystones";
  /** Teddy's stone on a 5 by 5 pond, and where he looks: 0 up, 1 right, 2 down, 3 left. */
  start: [number, number];
  heading: number;
  /** Paw prints stay on the stones Teddy left. */
  prints: boolean;
  /** Each forward call shows one dot per step. */
  dots: boolean;
  calls: { kind: "forward" | "left" | "right"; n: number; text: string }[];
  words: Record<"stones" | "stone" | "teddy" | "left" | "right" | "next" | "hear" | "call" | "lang", string> & { looks: string[] };
  ariaLabel: string;
}

/** Dance Maker: a ghost robot dances; line up one movement word per step. Answer: the words, comma joined. */
export interface DanceMakerGame extends GameBase {
  game: "dancemaker";
  /** Where the ghost stands before and after each step: x 0..6, y 0..4. */
  path: [number, number][];
  /** Which words each box takes: up/down, by the robot's nose, or by Teddy. */
  says: ("updown" | "nose" | "teddy")[];
  facing: "left" | "right";
  /** The edge Teddy stands on (shown on Teddy steps only, level with the robot); absent when no box uses Teddy words. */
  teddy?: "left" | "right";
  /** Whether the start of a step stays marked; without motion it always is. */
  footprint: boolean;
  cards: { id: string; name: string }[];
  words: Record<"stage" | "ghost" | "mine" | "watch" | "step" | "boxes" | "updownBox" | "updownRule" | "noseBox" | "teddyBox" | "noseRule" | "teddyRule" | "hear" | "lang", string>;
  ariaLabel: string;
}

/** Footprint trail: pick the rule badge, then write the washed-away numbers. Answer: `<badge>:<numbers>`, e.g. `add2:10,12`. */
export interface PrintsGame extends GameBase {
  game: "prints";
  /** The six footprints' numbers; "" for an empty one. */
  trail: string[];
  badges: { id: string; name: string }[];
  words: Record<"trail" | "print" | "empty" | "badges" | "pad", string>;
}

/** Fib Detective: a graph, three claims of "how many more or fewer", one of them false. Answer: `suspect:word:n`. */
export interface FibFinderGame extends GameBase {
  game: "fibfinder";
  style: "towers" | "rows" | "bars";
  groups: { id: string; emoji: string; name: string; count: number }[];
  max: number;
  claims: { a: number; b: number; word: "more" | "fewer"; n: number }[];
  suspects: { emoji: string; name: string }[];
  editWord: boolean;
  numbers: number[];
  words: Record<"graph" | "suspects" | "more" | "fewer" | "fix" | "wordPick" | "numberPick" | "sayMore" | "sayFewer" | "catch", string>;
}

/** Even Rows: lift pictures until two rows match. Answer: `L<lifted per row>_<number said, or x>`. */
export interface RowsEvenGame extends GameBase {
  game: "rowseven";
  rows: { id: string; emoji: string; name: string; n: number }[];
  /** "number": say how many were lifted; "find": the number is given, find the row. */
  mode: "number" | "find";
  words: { chart: string; key: string; lift: string; basket: string; numbers: string };
}

export interface EchoGame extends GameBase {
  game: "echo";
  shown: EchoPiece[];
  pads: EchoPiece[];
  /** How many beats to play. */
  slots: number;
  /** Write the sound's name under each beat (the youngest tier). */
  captions: boolean;
  words: { lane: string; pads: string; spot: string; listen: string };
}

/** Spell the Shape: tap tiles to write the shape's name. Answer: the shape id, or `spelling` for no shape name. */
export interface SpellShapeGame extends GameBase {
  game: "spellshape";
  /** SVG corners in a 200 by 200 box; empty for a circle. */
  points: string;
  /** The reader's language, which picks the tiles. */
  lang: string;
  tiles: { en: string[]; fr: string[] };
  /** How many tiles the name takes; 0 = not shown. */
  boxes: { en: number; fr: number };
  names: { id: string; word: string }[];
  words: { shape: string; tile: string; tiles: string; sign: string; empty: string };
}

/** Tide Treasures: say Flat or Solid, then name each shape. Answer: `flat.circle,solid.cone`, one part a shape. */
export interface ShapeCartGame extends GameBase {
  game: "shapecart";
  shapes: { group: "flat" | "solid"; shape: string; turn: number; form: number; paint: number }[];
  names: { flat: { id: string; word: string }[]; solid: { id: string; word: string }[] };
  words: { flat: string; solid: string; kinds: string; names: string; shape: string; row: string };
}

/** Patch the Sail: pick the patch with the hole's shape, turn and resize it. Answer: `shape:turn:size`. */
/** House Splitter: cut a picture into simple pieces and name them. Answer: `right`, or the name of the slip. */
export interface SplitterGame extends GameBase {
  game: "splitter";
  figure: import("../../world-games/splitter.js").FigureId;
  flip: boolean;
  /** Corners and junctions of the outline, counter-clockwise on a unit grid, y going up. */
  outline: import("../../world-games/splitter.js").Point[];
  /** The points the child can tap: the corners and each grid step along the edges. */
  dots: import("../../world-games/splitter.js").Point[];
  /** Whether the picture is a model made of blocks. */
  blocks: boolean;
  /** How many pieces to cut it into. */
  pieces: number;
  tint: number;
  names: { id: import("../../world-games/splitter.js").PieceName; name: string }[];
  words: Record<"drawing" | "dot" | "piece" | "names" | "cutting" | "cut" | "uncut" | "no" | "how" | "done", string>;
  ariaLabel: string;
}

/** Triangle Repair Shop: plank sides and pull a nail until it is a triangle. Answer: `right`, or the name of the slip. */
export interface TriRepairGame extends GameBase {
  game: "trirepair";
  corners: [number, number][];
  sides: import("../../world-games/trirepair.js").SideState[];
  bend: number[];
  /** Length of the hole in an open side. */
  gap: number;
  tint: number;
  words: Record<"drawing" | "tools" | "plank" | "pliers" | "side" | "corner" | "done" | "planked" | "pulled" | "back", string>;
}

/** Feel the Mystery Bag: feel spots on a hidden solid, then name it or find the named one. Answer: the solid. */
/** Geomeria Shower: a basket under the thing shaped like the sign's solid. Answer: `right`, or the name of the slip. */
export interface SolidRainGame extends GameBase {
  game: "solidrain";
  showers: import("../../world-games/solidrain.js").Shower[];
  /** The sign shows a drawing of the solid. */
  picture: boolean;
  /** The basket may wait on the grass when nothing matches. */
  grass: boolean;
  words: Record<"sign" | "shower" | "place" | "grassName" | "drop" | "basket" | "sky" | "caught" | "nothing", string>;
}

/** Shop Tag Fix-Up: put the right solid name on every thing. Answer: `right`, or what is left to fix. */
/** Cove Pen Robot: program arrow steps so the pen draws a copy of the model. Answer: `right`, or the name of the slip. */
export interface PenCopyGame extends GameBase {
  game: "pencopy";
  figure: import("../../world-games/pencopy.js").PenFigureId;
  moves: import("../../world-games/pencopy.js").PenMove[];
  modelStart: import("../../world-games/pencopy.js").Dot;
  copyStart: import("../../world-games/pencopy.js").Dot;
  arrows: import("../../world-games/pencopy.js").PenMove[];
  names: Partial<Record<import("../../world-games/pencopy.js").PenMove, string>>;
  words: { model: string; copy: string; picture: string; arrows: string; program: string; empty: string };
}

/** Cove Road Depot: sort drawn roads and ropes into straight and curved crates. Answer: `right`, or the name of the slip. */
export interface RoadSortGame extends GameBase {
  game: "roadsort";
  pieces: import("../../world-games/roadsort.js").RoadPiece[];
  bins: import("../../world-games/roadsort.js").RoadBin[];
  words: { road: string; rope: string; bench: string; straight: string; curved: string; both: string; back: string; empty: string };
}

/** Build the Path: lay straight and curved road pieces from the house to the lighthouse. Answer: `right`, or the slip. */
export interface PathBuildGame extends GameBase {
  game: "pathbuild";
  palette: import("../../world-games/pathbuild.js").PathForm[];
  straight: number;
  curved: number;
  first?: import("../../world-games/pathbuild.js").PathKind;
  start: number;
  goal: number;
  words: Record<import("../../world-games/pathbuild.js").PathForm | "depot" | "road" | "empty" | "house" | "light", string>;
}

/** Ruler Bridge: line a ruler up with two posts and draw along its edge. Answer: `right`, or the slip. */
export interface RulerBridgeGame extends GameBase {
  game: "rulerbridge";
  posts: { x: number; y: number; icon: string; name: string }[];
  /** The posts to join, by place in `posts`. */
  pairs: [number, number][];
  words: Record<"board" | "tools" | "left" | "right" | "up" | "down" | "turnLeft" | "turnRight" | "penBack" | "penOn" | "penDown" | "penUp" | "drawn", string>;
}

/** Pull the String Tight: tie a string between two pegs and pull it straight. Answer: `right`, or the slip. */
export interface StringTightGame extends GameBase {
  game: "stringtight";
  mode: import("../../world-games/stringtight.js").StringPuzzle["mode"];
  pegs: { x: number; y: number; icon: string; name: string }[];
  from: number;
  to?: number;
  pearl?: { x: number; y: number };
  slack: number;
  words: Record<"board" | "pegs" | "tie" | "pull" | "up" | "down" | "left" | "right" | "pearl", string>;
}

export interface LabelFixGame extends GameBase {
  game: "labelfix";
  items: import("../../world-games/labelfix.js").ShopItem[];
  /** Whether the names carry a drawing of their solid. */
  pictures: boolean;
  solids: import("../../world-games/labelfix.js").ShopSolid[];
  names: Partial<Record<import("../../world-games/labelfix.js").ShopSolid, string>>;
  words: Record<"shelf" | "choose" | "open" | "changed", string>;
}

export interface SolidBagGame extends GameBase {
  game: "solidbag";
  bags: import("../../world-games/solidbag.js").Bag[];
  /** Whether the name buttons carry a drawing of their solid. */
  pictures: boolean;
  /** Whether felt spots stay shown, or only the spot under the hand. */
  keep: boolean;
  names: Record<import("../../world-games/solidbag.js").Solid, string>;
  feelNames: Record<import("../../world-games/solidbag.js").Feel, string>;
  words: Record<"inside" | "spot" | "bag" | "bags" | "choose" | "take", string>;
}

export interface TurnFitGame extends GameBase {
  game: "turnfit";
  hole: import("../../world-games/turnfit.js").FitPatch;
  pieces: import("../../world-games/turnfit.js").FitPatch[];
  words: Record<"sail" | "patches" | "patch" | "controls" | "left" | "right" | "smaller" | "bigger" | "turned" | "resized", string>;
}

/** Tilted Hoop Sort: float each turned rope shape into its hoop. Answer: `<shape id>=<hoop id>` pairs. */
export interface TideHoopsGame extends GameBase {
  game: "tidehoops";
  shapes: import("../../world-games/tidehoops.js").HoopRope[];
  hoops: { id: string; label: string }[];
  words: Record<"pile" | "hoop" | "back" | "placed" | "removed" | "chosen", string>;
}

/** Depot Train: mark the repeating part, then add depot cars. Answer: `<cars in the part>:<colours added>`. */
export interface DepotTrainGame extends GameBase {
  game: "depottrain";
  shown: DepotCar[];
  stock: DepotBlock[];
  /** How many empty spots to fill. */
  slots: number;
  words: Record<"track" | "engine" | "car" | "spot" | "depot" | "left", string>;
  ariaLabel: string;
}

/** Tunnel Wagon: paint the numbered wagons hidden in a tunnel. Answer: their colours in number order, `,`-joined. */
export interface TunnelWagonGame extends GameBase {
  game: "tunnelwagon";
  /** The wagons outside the tunnel, wagon 1 first. */
  shown: import("../../world-games/tunnelwagon.js").TunnelColour[];
  /** The numbers of the wagons to paint, ascending. */
  targets: number[];
  /** Draw every hidden wagon up to the last asked one. */
  between: boolean;
  /** Write each visible wagon's colour under it. */
  captions: boolean;
  /** The true colours from the tunnel mouth to the last asked wagon, shown after the answer. */
  reveal: import("../../world-games/tunnelwagon.js").TunnelColour[];
  paints: import("../../world-games/tunnelwagon.js").TunnelPaint[];
  words: Record<"track" | "tunnel" | "engine" | "wagon" | "hidden" | "paints" | "empty", string>;
  ariaLabel: string;
}

/** Rule Machine: set the jump so the flagged box gets its number, then type the last box. Answer: `jump:last`. */
export interface StepDialGame extends GameBase {
  game: "stepdial";
  /** The number already in box 1. */
  start: number;
  boxes: number;
  /** The flagged box (0 = box 1) and the number it must get. */
  flagAt: number;
  flag: number;
  /** The jumps the dial offers; negative ones take away. */
  dials: number[];
  words: Record<"tape" | "box" | "flag" | "empty" | "dial" | "rule" | "pad" | "print", string>;
  ariaLabel: string;
}

/** Frog Hop Gap: set the hop, or the landing pad, of `start + hop = flag`. Answer: that number. */
export interface FrogPondGame extends GameBase {
  game: "frogpond";
  mode: "hop" | "end";
  pads: "all" | "marks" | "none";
  max: number;
  choices: number;
  start: number;
  /** The hidden one of `hop` and `flag` is absent. */
  hop?: number;
  flag?: number;
  words: Record<"pond" | "pad" | "jump" | "pick" | "start" | "hop" | "flag" | "lands", string>;
}

/** Harbour Bridges: join boats worth the same. Answer: `bX~bY,...` when every pair is right, else the slip's name. */
export interface BridgesGame extends GameBase {
  game: "bridges";
  boats: { id: string; terms: number[] }[];
  /** Draw dots under each number (the youngest tier). */
  dots: boolean;
  words: { boats: string; boat: string; bridges: string; none: string; remove: string; check: string; picked: string };
}

/** Balance or Tilt: call each locked scale. Answer: `left`, `level` or `right` per scale, `,`-joined. */
export interface TipCallGame extends GameBase {
  game: "tipcall";
  /** Signed terms on each pan: [8, -1] is 8 − 1. */
  scales: { id: string; left: number[]; right: number[] }[];
  words: Record<"scale" | "left" | "level" | "right" | "rule" | "go" | "yes" | "no", string>;
}

/** One pan of the harbour scale: number crates, and perhaps a balloon that takes weight away. */
export interface HarbourLoad {
  crates: number[];
  balloon?: number;
}

/** Harbour Scale: load the starred pan until both sides weigh the same. Answer: the total weight added. */
export interface HarbourScaleGame extends GameBase {
  game: "harbourscale";
  left: HarbourLoad;
  right: HarbourLoad;
  starred: "left" | "right";
  /** The crate weights on the dock. */
  stock: number[];
  /** Each dock crate can be used only once. */
  once: boolean;
  /** How many crates fit on the pan. */
  most: number;
  /** Draw one cube per unit on every crate. */
  cubes: boolean;
  words: Record<"left" | "right" | "star" | "rule" | "rack" | "add" | "off" | "crate" | "balloon" | "gap" | "locked" | "level" | "tipped" | "release", string>;
}

/** Window Flash: ten windows shown for a moment. Answer `L<first>D<dark>`: the lit part (or "how many more than 5") and the dark part. */
export interface TellFlashGame extends GameBase {
  game: "tellflash";
  /** Lit windows, 0-4 the top floor and 5-9 the bottom floor. */
  lit: number[];
  /** What the two answer slots ask, in order. */
  asks: ("more" | "lit" | "dark")[];
  ms: number;
  words: { look: string; again: string; shown: string; hidden: string; more: string; lit: string; dark: string; number: string; done: string; and: string; make: string };
}

/** Block shutter: a ten-frame partly behind a shutter. Answer: how many blocks the child built for the hidden part. */
export interface ShutterGame extends GameBase {
  game: "shutter";
  /** Blocks in all (10, or fewer at the top tier). */
  whole: number;
  /** Blocks in view; the shutter covers the other blocks. The spaces left over are empty and crossed. */
  seen: number;
  /** The frame fills from the right instead of the left. */
  mirrored: boolean;
  words: { frame: string; pile: string; add: string; take: string; open: string; how: string; total: string; empty: string };
}

/** One cut-out on the toy theatre of Stage Swap. */
export interface StagePiece {
  id: string;
  emoji: string;
  name: string;
}

/** Copy the Shelf: build the model's layout on an empty shelf. Answer: one letter per place, `.` when empty, shelves joined by `/`. */
export interface CopyShelfGame extends GameBase {
  game: "copyshelf";
  cols: number;
  /** The model, place by place (top shelf first, left to right): a block id, or `.`. */
  model: string[];
  /** The kinds of block to choose from; each can be used again. */
  tray: { id: string; name: string }[];
  /** The spoken name of each place, in the same order as `model`. */
  places: string[];
  words: Record<"model" | "yours" | "tray" | "empty" | "off" | "hear" | "lang", string>;
}

/** Tower Twin: stack blocks to copy the model. Answer: each tower's block ids bottom up, towers joined by `/`. */
export interface TowerCopyGame extends GameBase {
  game: "towercopy";
  /** The model towers, left first; each is listed from the bottom block up. */
  model: string[][];
  /** The kinds of block to choose from; each can be used again. */
  bin: { id: string; name: string }[];
  /** The name of each tower the child builds. */
  spots: string[];
  /** The spoken name of each height, bottom first; its length is the tallest tower allowed. */
  levels: string[];
  words: Record<"model" | "yours" | "bin" | "off" | "full" | "hear" | "lang", string>;
}

/** Stage Swap: send toys nearer or farther among the scenery. Answer: ids from front to back, comma-joined. */
export interface StageGame extends GameBase {
  game: "stage";
  /** Fixed pieces, front first. */
  scenery: StagePiece[];
  /** The pieces the child moves; they start off the stage. */
  toys: StagePiece[];
  /** The line shown in the photo, front first. */
  goal: string[];
  /** The photo put into words, one sentence each. */
  clues: string[];
  words: Record<"stage" | "photo" | "wings" | "nearer" | "farther" | "front" | "back" | "clues" | "hear" | "lang", string>;
}

/** One thing of Coin or Free?, with the place it is in when that matters. */
export interface CoinFreePiece {
  id: string;
  emoji: string;
  name: string;
  place?: { emoji: string; name: string };
}

/** Coin or Free?: each thing goes in the basket (pay) or on the grass (free). Answer: `pay`/`free` in thing order, `,`-joined. */
export interface CoinFreeGame extends GameBase {
  game: "coinfree";
  things: CoinFreePiece[];
  words: Record<"sky" | "basket" | "grass" | "basketSay" | "grassSay" | "back", string>;
}

/** Coin Shop: hand over the piece of money pictured on each toy's price tag. Answer: the piece ids, `.`-joined. */
export interface CoinShopGame extends GameBase {
  game: "coinshop";
  purse: import("../../world-games/coinShop.js").Money[];
  /** How far each purse piece is turned, in degrees (notes are drawn straight). */
  turns: number[];
  prices: import("../../world-games/coinShop.js").Money[];
  toys: import("../../world-games/coinShop.js").CoinShopThing[];
  /** The price pictures are grey rubbings. */
  rubbing: boolean;
  words: Record<
    "purse" | "hand" | "empty" | "price" | "give" | "back" | "toy" | "coin" | "note" | "rubbing" | "small" | "big" | "copper" | "silver" | "gold" | "green" | "blue" | "pink" | "round" | "hex" | "hole" | "star" | "fish" | "leaf" | "moon",
    string
  >;
}

/** Coin Swap Shop: swap a pile of money for the one piece worth the same. Answer: the value of that piece. */
export interface CoinSwapGame extends GameBase {
  game: "coinswap";
  /** The money the customer dropped in, in pile order. */
  pile: import("../../world-games/coinBelt.js").BeltMoney[];
  /** The pieces the machine can give out. */
  shelf: import("../../world-games/coinBelt.js").BeltMoney[];
  words: Record<"pile" | "shelf" | "out" | "empty" | "coinPiece" | "notePiece" | "put" | "back", string>;
  ariaLabel: string;
}

/** Coin Row Race: type the money passed at each flag along a row of equal coins. Answer: the flag numbers, "_"-joined. */
export interface CoinRaceGame extends GameBase {
  game: "coinrace";
  /** What every coin in the row is worth. */
  value: number;
  count: number;
  /** How many coins lie behind the runner at each flag; the last flag is the finish. */
  flags: number[];
  words: Record<"track" | "coinPiece" | "flag" | "empty" | "start" | "finish" | "pad" | "digit" | "hop" | "typed", string>;
  ariaLabel: string;
}

/** Coin Value Shelves: put each tray of money on the shelf worth the same. Answer: `tray=s<value>`, comma-joined. */
export interface CoinShelfGame extends GameBase {
  game: "coinshelf";
  items: import("../../world-games/coinShelf.js").CoinTray[];
  /** The values on the shelf signs, smallest first. */
  shelves: number[];
  words: Record<"trays" | "tray" | "shelf" | "coinPiece" | "notePiece" | "put" | "back", string>;
  ariaLabel: string;
}

/** Coin Memory: flip money and a toy's price picture, keep the pairs. Answer: all money ids, sorted, `+`-joined. */
export interface NameMoneyGame extends GameBase {
  game: "namemoney";
  /** The money on the table, in table order. */
  pieces: import("../../world-games/coinBelt.js").BeltMoney[];
  /** The name labels; there may be one more than there are pieces. */
  names: { id: string; text: string }[];
  words: Record<"table" | "box" | "coinPiece" | "notePiece" | "put" | "back" | "lang", string>;
  ariaLabel: string;
}

export interface CoinBeltGame extends GameBase {
  game: "coinbelt";
  /** The money on the belt, in riding order. */
  pieces: import("../../world-games/coinBelt.js").BeltMoney[];
  /** The names to snap, in order. */
  calls: string[];
  /** Seconds between two pieces. */
  pace: number;
  words: Record<"belt" | "tray" | "coinPiece" | "notePiece" | "hear" | "pause" | "move" | "now" | "snapped" | "lang", string>;
  ariaLabel: string;
}

export interface CoinPairsGame extends GameBase {
  game: "coinpairs";
  coins: import("../../world-games/coinShop.js").Money[];
  /** How far each coin card's piece is turned, in degrees. */
  turns: number[];
  tags: import("../../world-games/coinShop.js").Money[];
  toys: import("../../world-games/coinShop.js").CoinShopThing[];
  /** The price pictures are drawn without colour. */
  sketch: boolean;
  words: Record<
    "moneyRow" | "toyRow" | "moneyCard" | "toyCard" | "down" | "paid" | "same" | "turnBack" | "found" | "price" | "coin" | "note" | "small" | "big" | "copper" | "silver" | "gold" | "green" | "blue" | "pink" | "round" | "hex" | "hole" | "star" | "fish" | "leaf" | "moon",
    string
  >;
}

/** Hand each friend one toy per coin or note. Answer: the number of toys given to each friend, `.`-joined. */
export interface ShopkeeperGame extends GameBase {
  game: "shopkeeper";
  customers: import("../../world-games/shopkeeper.js").ShopCustomer[];
  toys: { kind: import("../../world-games/shopkeeper.js").ShopToyKind; emoji: string; name: string }[];
  words: Record<"shelf" | "hand" | "empty" | "wants" | "bag" | "back" | "bye" | "no" | "friend" | "till" | "coin" | "note" | "leaf" | "shell" | "flower", string>;
}

/** One thing on the start line: its true length and where its left end begins, in track steps. */
export interface StartLineStrip {
  id: "top" | "bottom";
  thing: "redRibbon" | "blueRibbon" | "yellowRope" | "greenPlank" | "bluePipe";
  name: string;
  len: number;
  start: number;
  /** A wavy thing covers only this many steps until it is pulled straight. */
  curl?: number;
}

/** Line up two things, then tap the longer or shorter one. Answer: `top`, `bottom` or `same`. */
export interface StartLineGame extends GameBase {
  game: "startline";
  rows: StartLineStrip[];
  track: number;
  line: number;
  /** Show a tick when a left end is on the start line (the youngest tier). */
  tick: boolean;
  choices: { id: string; label: string }[];
  words: { left: string; right: string; pull: string; first: string; curled: string; from: string; to: string; answers: string; flag: string };
}

/** A thing of the ladder of lengths; `len` and `at` (its loose left end) are in steps. */
export interface LengthLadderThing {
  id: "ribbon" | "rope" | "oar" | "pipe" | "plank" | "fish";
  name: string;
  len: number;
  at: number;
}

/** Ladder of Lengths: order three things on rungs beside a wall. Answer: their ids, top rung first, `,`-joined. */
export interface LengthLadderGame extends GameBase {
  game: "lengthladder";
  things: LengthLadderThing[];
  track: number;
  /** Which length goes on the top rung. */
  top: "long" | "short";
  /** A thing put on a rung slides to the wall by itself (the youngest tier). */
  snap: boolean;
  words: { pier: string; ladder: string; rung: string; top: string; push: string; wall: string; loose: string; empty: string };
}

/** A closed parcel for the seesaw: its weight only shows in the tilt. */
export interface SeesawThing {
  id: "redBox" | "blueSack" | "greenBarrel" | "yellowChest";
  name: string;
  size: 1 | 2 | 3;
  weight: number;
}

/** Put the `need` parcels on a seesaw, then answer: a parcel id or `same`; or `heavier`, `lighter`, `same`. */
export interface SeesawGame extends GameBase {
  game: "seesaw";
  things: SeesawThing[];
  need: string[];
  /** Degrees the beam leans when the two sides differ. */
  tilt: number;
  choices: { id: string; label: string }[];
  words: { quay: string; seesaw: string; left: string; right: string; put: string; take: string; first: string; down: string; up: string; level: string; answers: string };
}

/** Drop each load on a spring beside a brick's spring, then pick its crate. Answer: `load=crate` pairs, `,`-joined. */
export interface SpringPadsGame extends GameBase {
  game: "springpads";
  loads: { id: "box" | "sack" | "barrel" | "chest"; name: string; size: 1 | 2 | 3; weight: number }[];
  /** The brick's weight: how far its spring is squashed. */
  brick: number;
  /** Paint a line at the brick's height across both springs (the youngest tier). */
  line: boolean;
  bins: { id: string; label: string }[];
  words: { pads: string; crates: string; drop: string; lower: string; higher: string; level: string };
}

/** Start the wind on each roof, then tap the lighter or heavier thing. Answer: the tapped things, `,`-joined. */
export interface WindyGame extends GameBase {
  game: "windy";
  roofs: {
    job: "lighter" | "heavier";
    /** Top lane first. The lighter thing has the longer `slide`. */
    things: { id: "box" | "case" | "bag" | "drum" | "chest" | "bin"; name: string; size: 1 | 2 | 3; start: number; slide: number }[];
  }[];
  words: { wind: string; lighter: string; heavier: string; roof: string; far: string; little: string };
}

/** One container on a pouring bench; `w * h` is what it holds. */
export interface TipJugVessel {
  id: "jug" | "bucket" | "mug" | "pot" | "jar" | "tin";
  name: string;
  w: number;
  h: number;
}

/** Pour on each bench, then answer its sign. Answer: `a`/`b`/`same`/`spill`/`room`/`full` per bench, `,`-joined. */
export interface TipJugGame extends GameBase {
  game: "tipjug";
  benches: { job: "more" | "less" | "back"; from: "a" | "b"; a: TipJugVessel; b: TipJugVessel }[];
  /** Whether "the same" is offered. */
  same: boolean;
  words: Record<"pour" | "more" | "less" | "back" | "orSame" | "same" | "spill" | "room" | "full" | "empty" | "spilled" | "partly" | "brim" | "bench", string>;
}

/** Give each thirsty animal a cup (`w * h` and `splashes` are what it holds). Answer: each animal's cup id, `,`-joined. */
export interface CupMatchGame extends GameBase {
  game: "cupmatch";
  rounds: {
    animals: { id: "mouse" | "frog" | "dog" | "goat" | "elephant" | "hippo"; name: string; size: 1 | 2 | 3 }[];
    cups: { id: "red" | "blue" | "green" | "yellow" | "purple"; name: string; w: number; h: number; splashes: number }[];
  }[];
  words: Record<"fill" | "full" | "splashes" | "pickFirst" | "picked" | "gets" | "next" | "animals" | "cups", string>;
}

/** Choose the tool for each job from close-ups of the tools' markings. Answer: each job's tool id, `,`-joined. */
export interface ZoomToolGame extends GameBase {
  game: "zoomtool";
  jobs: { thing: "fish" | "boat" | "bucket" | "soup" | "crate"; attr: "length" | "weight" | "capacity" | "temperature" | "time"; text: string }[];
  lenses: { id: "ruler" | "scale" | "jug" | "thermometer" | "clock"; look: string; name: string }[];
  /** Whether the child may zoom out to see the whole tools. */
  zoomOut: boolean;
  words: Record<"next" | "zoom" | "tools" | "job" | "picked", string>;
}

/** One instrument that can be coupled into a wagon. */
export interface CoupleCar {
  id: string;
  emoji: string;
  name: string;
}

/**
 * Mend a train: tap a wagon of the train, then the instrument that goes in it. `wagons` are the instrument ids the
 * wagons hold at the start ("" = empty). Answer: the instrument id of every wagon, in train order, `,`-joined.
 */
export interface CoupleGame extends GameBase {
  game: "couple";
  wagons: string[];
  depot: CoupleCar[];
  words: { lane: string; depot: string; wagon: string; empty: string; pickWagon: string; pickCar: string };
}

/** One instrument on the stage lights. */
export interface LightPiece {
  id: string;
  emoji: string;
  name: string;
}

/**
 * Stage lights: the band has played `shown`; `spots` dark spots follow. Tap every spot where `target` will play (tap
 * again to turn it off). Answer: one letter per spot, `x` = lit, `o` = dark, e.g. `xoxo`.
 */
export interface LightsGame extends GameBase {
  game: "lights";
  shown: LightPiece[];
  target: LightPiece;
  spots: number;
  /** Write each sound's name under its picture (the youngest tier). */
  captions: boolean;
  /** Draw a bar after every two beats (the youngest tier). */
  pairs: boolean;
  words: { lane: string; stage: string; target: string; spot: string; lit: string; dark: string };
}

/** One sound of the band that can be tapped into the repeat box or onto a beat. */
export interface MendPiece {
  id: string;
  emoji: string;
  name: string;
}

/**
 * Mend the rhythm: tap the sounds that repeat into the repeat box (the unit, at most `maxUnit`), then mend the tune: tap a
 * beat, then the sound that belongs there. `row` holds the sound ids of the damaged tune ("" = a missing beat).
 * Answer: the unit ids joined by `.`, `|`, then every beat of the mended tune joined by `.`, e.g. `drum.bell|drum.bell.drum.bell`.
 */
export interface MendGame extends GameBase {
  game: "mend";
  row: string[];
  pads: MendPiece[];
  maxUnit: number;
  /** Draw a bar after every `bars` beats (0 = none). */
  bars: number;
  /** Show the repeat box stamped again and again under the tune (the youngest tier). */
  stamp: boolean;
  /** Write each sound's name under its beat (the youngest tier). */
  captions: boolean;
  words: { unit: string; row: string; pads: string; beat: string; empty: string; full: string; pickUnit: string; pickBeat: string; pickPad: string };
}

/** One sound of the closed-up tune that can be put into the row. */
export interface SplicePiece {
  id: string;
  emoji: string;
  name: string;
}

/**
 * Closed-up tune: `row` is a tune squeezed together (a beat fell out, or an extra one slipped in) and is meant to be
 * `target` beats long. Tap a beat then "take out" to remove it, or tap a sound then a place to put it in. Answer: the
 * sound id of every beat of the mended tune, `.`-joined, e.g. `drum.bell.drum.bell`.
 */
export interface SpliceGame extends GameBase {
  game: "splice";
  row: string[];
  pads: SplicePiece[];
  /** The repeat shown on a card (the youngest tier); empty = no card. */
  unit: string[];
  target: number;
  /** Write each sound's name under its beat (the youngest tier). */
  captions: boolean;
  /** Show how many beats the tune has now, next to how many it should have. */
  counter: boolean;
  words: { row: string; pads: string; unit: string; target: string; now: string; beat: string; place: string; takeOut: string; pickAny: string; pickPad: string; pickBeat: string };
}

/** One sound of the torn rhythm tape. */
export interface RewindPiece {
  id: string;
  emoji: string;
  name: string;
  tone: number;
}

/**
 * Rewind and play on: a rhythm tape torn at both ends. `row` holds the sound id of every beat, left to right ("" = a torn
 * beat to fill, before and after the beats that are left). Tap a torn beat, then the pad that belongs there. Answer: the
 * pad id of every torn beat, left to right, `,`-joined.
 */
export interface RewindGame extends GameBase {
  game: "rewind";
  row: string[];
  pads: RewindPiece[];
  /** Draw a bar before these beat positions (the youngest tier marks the rounds). */
  bars: number[];
  /** Write each sound's name under its beat (the youngest tier). */
  captions: boolean;
  words: { tape: string; pads: string; beat: string; empty: string; before: string; after: string; play: string };
}

/**
 * Parade Blocks: wagons of creatures pass one at a time; the child stacks one block per creature in the column of its
 * colour. Answer: each column's id and height in drawing order, `-`-joined, such as `blue3-red5`.
 */
export interface BlockParadeGame extends GameBase {
  game: "blockparade";
  cols: { id: "red" | "blue" | "yellow"; mark: string; name: string; add: string }[];
  wagons: { colour: "red" | "blue" | "yellow" | "green"; body: 0 | 1 | 2 }[][];
  names: Record<"red" | "blue" | "yellow" | "green", string>;
  words: Record<"wagon" | "next" | "last" | "restart", string>;
}

/**
 * Fill the Order Chart: the child carries fruit from the crate into the rows of a 1:1 pictogram, following an order card.
 * Answer: per row in drawing order `row:apples.plums.lemons`, rows joined by `-`.
 */
export interface OrderFillGame extends GameBase {
  game: "orderfill";
  rows: { id: "apple" | "plum" | "lemon"; name: string; add: string; take: string }[];
  crate: { id: "apple" | "plum" | "lemon"; name: string; pick: string }[];
  card: (
    | { kind: "num"; fruit: "apple" | "plum" | "lemon"; n: number }
    | { kind: "more" | "fewer"; fruit: "apple" | "plum" | "lemon"; n: number; than: "apple" | "plum" | "lemon" }
    | { kind: "ask"; fruit: "apple" | "plum" | "lemon" }
    | { kind: "total"; n: number }
  )[];
  titles: Record<"apple" | "plum" | "lemon", string>;
  many: Record<"apple" | "plum" | "lemon", string>;
  words: Record<"card" | "crate" | "key" | "colon" | "more" | "fewer" | "total" | "fruit", string>;
}

/**
 * ABC Parade: lines of animals marching in a repeating round. For every line the child adds `add` marchers and chooses the
 * dance (a round of moves) with the same shape. Answer: per line `ids.joined.by.dots:danceId`, lines joined by `|`.
 */
export interface ParadeGame extends GameBase {
  game: "parade";
  lines: { shown: string[]; pads: string[] }[];
  animals: { id: string; emoji: string; name: string }[];
  dances: { id: string; moves: { emoji: string; name: string }[] }[];
  add: number;
  /** Draw a bar between rounds (the youngest tier). */
  bars: boolean;
  /** Show the chosen dance's moves under the marchers (the youngest tier). */
  preview: boolean;
  words: { line: string; flag: string; waiting: string; dance: string; empty: string };
}

export interface GiftGame extends GameBase {
  game: "gift";
  friend: { emoji: string; name: string };
  /** The sounds the friend wished for. */
  liked: { id: string; emoji: string; name: string }[];
  /** The sounds on offer (one more than wished for). */
  sounds: { id: string; emoji: string; name: string }[];
  check: { pieces: string[]; rounds: number[]; spots: number };
  words: { wish: string; size: string; song: string; sounds: string; card: string; say: string; empty: string };
}

export interface StampGame extends GameBase {
  game: "stamp";
  /** The old flags, each a list of repeated parts. */
  flags: { id: string; emoji: string; name: string }[][][];
  /** Whether the old flags show a gap between their parts. */
  gaps: boolean;
  pictures: { id: string; emoji: string; name: string }[];
  check: { pieces: string[]; longest: number; wall: string[] };
  words: { old: string; flag: string; mine: string; carve: string; add: string; goes: string; empty: string; copy: string; yours: string; later: string; circle: string; triangle: string; square: string };
}

/** One toy of the toy-bins game: its looks and its spoken name. */
export interface ToyPiece {
  id: string;
  colour: string;
  shape: string;
  size: string;
  label: string;
}

/** Put every toy in the bin that shows its colour, shape or size. Answer: `toyId=binId` pairs in item order, `,`-joined. */
export interface ToyBinsGame extends GameBase {
  game: "toybins";
  items: ToyPiece[];
  bins: { id: string; label: string; trait: "colour" | "shape" | "size"; value: string }[];
  words: { pile: string; pickToy: string; pickBin: string; bin: string };
}

/** One piece of washing: its three looks and its spoken name. */
export interface LaundryPiece {
  id: string;
  kind: string;
  colour: string;
  pattern: string;
  label: string;
  /** Which sign (rule) is up when this piece reaches the fork. */
  phase: number;
}

/**
 * Laundry Line Switch: pieces roll along a belt to a fork. The child points the switch (a lever that stays where it is
 * left) at a basket, then rolls the belt: the front piece goes the way the switch points. The sign at the fork can change
 * during the shift (phases), and the baskets change with it.
 * Answer: `pieceId=basketId` pairs in belt order, `,`-joined.
 */
export interface LaundryGame extends GameBase {
  game: "laundry";
  items: LaundryPiece[];
  phases: { sign: string; bins: { id: string; label: string; trait: "kind" | "colour" | "pattern" | "rest"; value: string }[] }[];
  words: { belt: string; fork: string; point: string; roll: string; tap: string; done: string; now: string; sign: string };
}

/** One thing to test at the magic gate: its looks (or its emoji), its spoken name and whether the gate lets it through. */
export interface GateThing {
  id: string;
  colour?: string;
  shape?: string;
  size?: string;
  emoji?: string;
  kind?: string;
  label: string;
  passes: boolean;
}

/** One rule card of the gate game: the look it names (a colour, shape, size or kind of thing) and its words. */
export interface GateCardData {
  id: string;
  label: string;
  trait: "colour" | "shape" | "size" | "kind";
  value: string;
  icon?: string;
}

/**
 * Guess the Gate: test things at a magic gate (it lets some through, bounces the rest back), then pick the rule card that
 * names what the gate lets through. The cards wake up once the things seen (the `given` ones went through already) leave
 * only one card possible. Answer: the id of the chosen card.
 */
export interface GateGame extends GameBase {
  game: "gate";
  things: GateThing[];
  cards: GateCardData[];
  given: string[];
  words: { shelf: string; test: string; pickThing: string; pickGate: string; through: string; bounced: string; cards: string; more: string; ready: string; tested: string; yes: string; no: string };
}

/** Feed the Shape Gobbler: move the shapes it names from the pile into its mouth. */
export interface GobblerGame extends GameBase {
  game: "gobbler";
  pieces: {
    id: string;
    kind: "circle" | "triangle" | "square" | "oval" | "rectangle" | "rhombus";
    points: [number, number][];
    rx: number;
    ry: number;
    angle: number;
    scale: number;
    colour: number;
  }[];
  order: string[];
  words: Record<"pile" | "mouth" | "tummy" | "hear" | "how" | "lang" | "circle" | "triangle" | "square" | "oval" | "rectangle" | "rhombus", string>;
  ariaLabel: string;
}

/** Name Tag Parade: give every solid on the stage its name; a tag can be used again. Answer: the verdict (`right`). */
/** Tool Pairs: pair each measuring question card with the tool that answers it. Answer: the verdict (`right`). */
/** Test two things at a time, then line them all up. Answer: the ids left to right `,`-joined, or the middle one's id. */
export interface ParcelParadeGame extends GameBase {
  game: "parcelparade";
  attr: "weight" | "length" | "capacity";
  task: "line" | "middle";
  dir: "asc" | "desc";
  things: { id: "red" | "blue" | "green" | "yellow" | "purple"; name: string; v: number; size: 1 | 2 | 3 }[];
  words: Record<"quay" | "station" | "test" | "spot" | "star" | "line" | "more" | "less" | "first" | "last", string>;
}

/** Wrong Carriage: move the out-of-place wagon back. Answer: wagon ids from the engine, `,`-joined, then `|<flagged id>` when `flag`. */
export interface SizeTrainGame extends GameBase {
  game: "sizetrain";
  attr: "length" | "weight" | "capacity";
  dir: "asc" | "desc";
  flag: boolean;
  cars: { id: string; name: string; emoji: string; v: number }[];
  words: Record<"train" | "engine" | "rule" | "tip" | "place" | "length" | "flag" | "flagged", string>;
}

/** Fill the gap(s) of a line that goes in order. Answer: the piece ids put in the gaps, left to right, `,`-joined. */
export interface FitMiddleGame extends GameBase {
  game: "fitmiddle";
  attr: "length" | "capacity" | "weight";
  /** The line from left to right: the value of each thing standing there, 0 for a gap. */
  places: number[];
  pieces: { id: string; v: number }[];
  words: Record<"item" | "size" | "line" | "loose" | "gap" | "back" | "put", string>;
}

export interface ToolPairsGame extends GameBase {
  game: "toolpairs";
  jobs: ToolJob[];
  tools: ToolId[];
  /** Tools lie face up and a tap pairs them; otherwise the child judges each turned pair. */
  open: boolean;
  words: Record<
    | "lang" | "jobs" | "tools" | "job" | "tool" | "yes" | "no" | "ask" | "judge" | "first" | "firstOpen"
    | "needJob" | "needTool" | "pair" | "different" | "found" | "miss",
    string
  >;
  captions: Record<ToolAttr, string>;
  things: Record<ToolThing, string>;
  names: Record<ToolId, string>;
  ariaLabel: string;
}

/** Shore Flip Pairs: turn a picture card and a name card and judge the name. Answer: the verdict (`right`). */
export interface SolidFlipGame extends GameBase {
  game: "solidflip";
  pics: Exhibit[];
  /** The solid named by each name card, in the order dealt. */
  deck: SolidName[];
  labels: Record<SolidName, string>;
  words: Record<
    | "lang" | "pictures" | "names" | "picture" | "name" | "yes" | "no" | "ask" | "first" | "needName" | "needPicture" | "judge"
    | "pair" | "different" | "found" | "miss" | Exclude<Exhibit["look"], "plain"> | `plain_${SolidName}`,
    string
  >;
  ariaLabel: string;
}

/** Solid Fishing Pond: catch, one by one, the floating solid whose name is called. Answer: the verdict (`right`). */
export interface SolidPondGame extends GameBase {
  game: "solidpond";
  solids: Exhibit[];
  /** The names called, in order. */
  calls: SolidName[];
  words: Record<
    | "lang" | "pond" | "bucket" | "solid" | "hear" | "of" | "caught" | "miss"
    | Exclude<Exhibit["look"], "plain"> | `plain_${SolidName}` | `call_${SolidName}`,
    string
  >;
  ariaLabel: string;
}

export interface NameTagsGame extends GameBase {
  game: "nametags";
  things: Exhibit[];
  tags: SolidName[];
  names: Record<SolidName, string>;
  words: Record<"lang" | "solid" | "empty" | "picked" | "placed" | "first" | "done" | "miss" | "stage" | "tags", string>;
  ariaLabel: string;
}

/** Letterbox or Toy Chest: post each flat thing, put each solid one in the chest. Answer: the verdict (`right`). */
export interface FlatPostGame extends GameBase {
  game: "flatpost";
  items: PostItem[];
  words: Record<"letterbox" | "chest" | "item" | "of" | "miss" | "stage", string>;
  ariaLabel: string;
}

/** Ramp Predictor: guess what each solid does on the slide or under a block, then let go. Answer: the verdict (`right`). */
export interface SlideRampGame extends GameBase {
  game: "slideramp";
  turns: RampTurn[];
  names: Record<string, string>;
  words: Record<RampWord, string>;
  ariaLabel: string;
}

/** Tilt the Tray: load the things that must roll and stay, turn cylinders, then tilt. Answer: the verdict (`right`). */
export interface TiltTrayGame extends GameBase {
  game: "tilttray";
  items: TrayThing[];
  roll: number;
  stay: number;
  canTurn: boolean;
  names: Record<string, string>;
  words: Record<TrayWord, string>;
  ariaLabel: string;
}

/** Stack the Tower: put solids on one another until the tower is high enough. Answer: `right`, or why a piece fell. */
export interface TowerUpGame extends GameBase {
  game: "towerup";
  items: TowerThing[];
  floors: number;
  canTurn: boolean;
  names: Record<string, string>;
  words: Record<TowerWord, string>;
  ariaLabel: string;
}

/** Fill the Outline: join shapes until a picture is full. Answer: `full`, or `stuck` when nothing left fits. */
export interface JigFillGame extends GameBase {
  game: "jigfill";
  picture: string;
  target: number[];
  pieces: FillPiece[];
  canTurn: boolean;
  words: Record<FillWord, string>;
  ariaLabel: string;
}

/** Slide Together: slide one tile against another. Answer: the name of the new shape. */
export interface SlideJoinGame extends GameBase {
  game: "slidejoin";
  a: Point[];
  b: Point[];
  turn: number;
  /** Set when the child names the shape: the one way the tile slides. */
  slide?: Point;
  colour: number;
  names: { id: JoinShape; label: string }[];
  icons: boolean;
  words: Record<JoinWord, string>;
  ariaLabel: string;
}

/** Sea Glass Shapes: pick the two pieces that join into the glowing shape. Answer: `fits`, `small`, `big` or `shape`. */
export interface SeaGlassGame extends GameBase {
  game: "seaglass";
  shape: string;
  target: number[];
  pieces: GlassPiece[];
  canTurn: boolean;
  words: Record<GlassWord, string>;
  ariaLabel: string;
}

/** Shape Hunt in Town: tap every thing with the card's shape, then press done. Answer: the verdict on the taps (`right`). */
export interface StreetHuntGame extends GameBase {
  game: "streethunt";
  items: HuntItem[];
  target: FlatShape | SolidShape;
  words: Record<HuntWord, string>;
  ariaLabel: string;
}

/** Trace and Name: trace around one thing, then pick its shape's card. Answer: the card's shape. */
export interface TraceShapeGame extends GameBase {
  game: "traceshape";
  art: TraceArt;
  angle: number;
  /** Width and height factors of the drawing, so a square thing can be a little long. */
  stretch: [number, number];
  solid: boolean;
  colour: number;
  name: string;
  /** The line around the thing, one part from each dot to the next. */
  parts: TracePoint[][];
  cards: TraceCard[];
  words: Record<TraceWord, string>;
  ariaLabel: string;
}

/** Last Number Tag: groups counted one number word at a time, then the tag that tells how many of one kind. */
export interface LastTagGame extends GameBase {
  game: "lasttag";
  groups: { emoji: string; name: string; order: number[] }[];
  ask: number;
  rack: number[];
  /** Counted animals stay, wearing their tag; otherwise they swim out of sight. */
  keep: boolean;
  words: { lang: string; count: string; again: string; creek: string; reeds: string; tags: string; sign: string };
}

/** Touch Once: touch each pond animal one time, then say how many while the pond is covered. */
export interface TouchOnceGame extends GameBase {
  game: "touchonce";
  critters: { x: number; y: number; emoji: string; name: string; target: boolean }[];
  /** Touched animals wear a star and cannot be counted again; a tiny star is harder to spot. */
  tiny: boolean;
  /** The one kind to touch, or "" when every animal counts. */
  only: string;
  rack: number[];
  words: { lang: string; pond: string; star: string; done: string; again: string; tags: string; hidden: string; already: string };
}

/** Firefly Flash: a picture lights up for a moment; tap the number that says how many. Answer: that number. */
export interface FireflyFlashGame extends GameBase {
  game: "fireflyflash";
  groups: { kind: "fireflies" | "die" | "hand"; n: number; cells: number[] }[];
  /** How long the picture stays lit, in milliseconds. */
  ms: number;
  words: { look: string; again: string; shining: string; dark: string; pads: string };
}

/** Dot Snap: cards turn one at a time; snap each one showing as many as the card before. Answer: snapped places. */
export interface DotSnapGame extends GameBase {
  game: "dotsnap";
  cards: { kind: "pebbles" | "die" | "hands" | "frame"; n: number; cells: number[] }[];
  /** The card before stays in view; otherwise it is turned over. */
  open: boolean;
  /** Each card covers itself after a glance. */
  hide: boolean;
  words: { card: string; before: string; turned: string; covered: string; snap: string; next: string; look: string; again: string; pile: string; pebbles: string; die: string; hands: string; frame: string };
}

/** Flash and Fill: two groups of shells show and hide; fill a ten-frame with one counter each. Answer: how many placed. */
export interface ShellFlashGame extends GameBase {
  game: "shellflash";
  /** "add": the second group arrives after the first hides. "put": both show at once. */
  story: "add" | "put";
  groups: { n: number; cells: number[]; lid: boolean }[];
  ms: number;
  words: Record<
    "first" | "second" | "look" | "again" | "hidden" | "shell" | "shells" | "frame" | "space" | "done" | "and" | "make",
    string
  >;
}

/** Tag the baskets: put a word card (more, fewer, same or equal) on each basket. Answer: the two words `more,fewer`. */
export interface TagBasketsGame extends GameBase {
  game: "tagbaskets";
  baskets: { owner: string; face: string; cells: number[]; size: "big" | "mid" | "small" }[];
  cards: { id: string; name: string }[];
  words: { cards: string; empty: string; piece: string; lang: string };
}

/** Bridge Hops: a crab on stone `a` of two ten-frame piers hops `b` stones up, first to ten, then the rest. Answer: the landing stones `10>13` (or `13` for one hop). */
export interface BridgeHopGame extends GameBase {
  game: "bridgehop";
  a: number;
  b: number;
  /** The ten stone is gold (first tier). */
  gold: boolean;
  /** The stones after ten show no number until the crab lands on them (third tier). */
  blank: boolean;
  words: Record<"pier" | "stone" | "here" | "hop", string>;
}

/**
 * Deal Out the Feast: deal the pile one piece at a time to each friend's plate (and take extras back) until the pile is
 * empty and every plate is the same, then say how many each friend has. Answer: that number, such as "3"; or "oneMore" /
 * "manyMore" when "I'm done" is pressed with plates that differ by one / by more.
 */
/** Party Bags: put toys in bags so every used bag holds `size`. Answer: the used bag sizes ("2-2-2"), or the slip. */
export interface PartyBagsGame extends GameBase {
  game: "partybags";
  /** "make": counts shown on the bags. "choose": spare bags. "all": pack every toy, the number of bags is not given. */
  mode: "make" | "choose" | "all";
  icon: string;
  groups: number;
  size: number;
  /** Bags on the table. */
  bags: number;
  /** Toys in the box at the start. */
  box: number;
  words: Record<"bags" | "each" | "pack" | "box" | "bag" | "put" | "out" | "how" | "done" | "of", string>;
}

export interface DealOutGame extends GameBase {
  game: "dealout";
  /** "count": each plate also shows its number. "plain": pieces only. "sack": the rest of the pile is a sack showing its number. */
  mode: "count" | "plain" | "sack";
  icon: string;
  /** Pieces on each plate at the start (one entry per friend). */
  plates: number[];
  /** Pieces in the pile at the start. */
  pile: number;
  /** The numbers the child can pick for "how many each". */
  nums: number[];
  friends: { icon: string; name: string; give: string; take: string }[];
  words: Record<"how" | "finish" | "pile" | "sack" | "done" | "ask" | "each", string>;
}

/**
 * Fair or Not Fair?: inspect 3 or 4 finished shares (fruit on plates, cakes cut in pieces or slices handed out) and
 * stamp each one fair or not fair, then check. Answer: every share with its stamp, such as "a=fair,b=unfair,c=fair".
 */
export interface FairStampGame extends GameBase {
  game: "fairstamp";
  cards: {
    id: string;
    type: "plates" | "slices" | "bar" | "sector" | "slant";
    friends: { icon: string; name: string }[];
    icon: string;
    counts: number[];
    vh: number;
    round: boolean;
    parts: { pts: number[]; arc: number[]; who: number; at: [number, number] }[];
  }[];
  /** Each plate shows its number (first tier). */
  numbers: boolean;
  /** The fruit is scattered on the plate (third tier). */
  scatter: boolean;
  words: Record<"how" | "fair" | "notFair" | "check" | "card" | "cake" | "plates" | "look", string>;
}

/** Teen Train: move cargo from the back carriage into the front one until it holds ten, then pick the number on the train. Answer: a + b, such as "13". */
export interface TeenTrainGame extends GameBase {
  game: "teentrain";
  a: number;
  b: number;
  /** "open": the back carriage is a ten-frame. "pile": a loose heap. "closed": a shut wagon showing only its number. */
  mode: "open" | "pile" | "closed";
  icon: string;
  /** The numbers on the plates the child can pick from, in order. */
  plates: number[];
  words: Record<"train" | "front" | "back" | "seat" | "taken" | "empty" | "counter" | "wagon" | "move" | "plate" | "how" | "full" | "ask", string>;
}

/** Ten-Frame Rebuild: a picture shows for a moment; build that many in an empty ten-frame. Answer: how many placed. */
export interface TenFlashGame extends GameBase {
  game: "tenflash";
  groups: { kind: "frame" | "die" | "hand"; n: number; cells: number[] }[];
  /** How long the picture stays up, in milliseconds. */
  ms: number;
  /** Offer the "row of 5" button. */
  five: boolean;
  words: { look: string; again: string; shown: string; hidden: string; frame: string; space: string; row: string; done: string; and: string };
}

/** Still the Same?: move the ducks into a new shape, then judge the amount. Answer: "same" or "different". */
export interface StillSameGame extends GameBase {
  game: "stillsame";
  /** How many ducks are on the pond before they move. Never written on screen. */
  start: number;
  /** Ducks that walk out to the grass, and new ones that swim in. */
  out: number;
  came: number;
  words: { pond: string; grass: string; came: string; shapes: string; ring: string; bunch: string; spread: string; verdict: string; same: string; different: string };
}

/** One Fewer Barrel: roll one barrel away and tap how many are left. Answer: "rolled:left", or "left1:left2" for the ship. */
export interface BarrelGame extends GameBase {
  game: "barrel";
  count: number;
  /** The barrels are inside the ship: two roll out, one after the other. */
  hidden: boolean;
  numbers: number[];
  words: Record<"dock" | "ship" | "sea" | "barrel" | "how" | "roll" | "rollMore" | "number" | "left" | "first" | "then" | "rolled", string>;
}

/** Empty Basket: feed the hedgehog until it is full, then name how many are in the basket. Answer: "0", "1", ... */
export interface EmptyBasketGame extends GameBase {
  game: "emptybasket";
  apples: number;
  /** Pears share the basket and are never eaten. */
  pears: number;
  /** Apples the hedgehog eats before it is full. */
  eats: number;
  /** The fruit the question is about; bananas are never in the basket. */
  ask: "apple" | "pear" | "banana";
  stones: number[];
  /** Show each number's amount as dots under it. */
  dots: boolean;
  words: Record<"basket" | "hedgehog" | "apple" | "pear" | "banana" | "hungry" | "yum" | "full" | "none" | "only" | "stones", string>;
}

/** Cottage Count Sort: send each group of gnomes to the cottage for that many. Answer: "c0=h1,c1=h0,...". */
export interface CottageSortGame extends GameBase {
  game: "cottagesort";
  /** Each group as its standing places, in percent of a square. */
  cards: { id: string; spots: [number, number][] }[];
  /** `number` is 0 and `yard` holds the cottage's own gnomes when the door shows no number. */
  doors: { id: string; number: number; dots: boolean; yard: [number, number][] }[];
  words: Record<"group" | "groups" | "cottage" | "gnome" | "yard" | "mat" | "send" | "done", string>;
}

/** Tricky Rows: a stretched row and a squeezed row; say who has more. Answer: "top", "bottom" or "same". */
export interface TrickyRowsGame extends GameBase {
  game: "trickyrows";
  emoji: string;
  /** How big each thing is, in percent of the row's width. */
  size: number;
  /** Each thing as [x in percent of the width, line 0 or 1]. The count is never written. */
  top: [number, number][];
  bottom: [number, number][];
  words: Record<"otter" | "beaver" | "same" | "otterRow" | "beaverRow" | "thing" | "matched", string>;
}

/** Pair Them Up: join one of each, then say which group has more or fewer, or `same`. Answer: `a`, `b` or `same`. */
export interface PairUpGame extends GameBase {
  game: "pairup";
  kind: "rabbit" | "bee" | "dog" | "squirrel";
  ask: "more" | "fewer";
  a: { face: string; size: "big" | "mid" | "small"; spots: { col: number; row: number; dx: number; dy: number }[] };
  b: { face: string; size: "big" | "mid" | "small"; spots: { col: number; row: number; dx: number; dy: number }[] };
  words: Record<"one" | "two" | "paired" | "start" | "done" | "meadow" | "answers" | "groupA" | "groupB" | "same", string>;
}

/** Zero Gate: sort cards into numbers and not numbers, then tap how many animals are on the pond. Answer: "c0=in,c1=out,...;c2". */
export interface ZeroGateGame extends GameBase {
  game: "zerogate";
  cards: { id: string; face: string; name?: string }[];
  animal: "frog" | "duck";
  /** The lily pads of the pond, each with its animal or "". */
  pads: ("frog" | "duck" | "")[];
  words: Record<"card" | "tag" | "gate" | "reeds" | "gateShort" | "reedsShort" | "beaver" | "pond" | "frog" | "duck" | "pad" | "cardsLeft" | "howMany" | "step1" | "step2", string>;
}

/** Number Hunt: catch every card with the sign's number. Answer: the caught cards' places, `1+4`. */
export interface NumberHuntGame extends GameBase {
  game: "numberhunt";
  /** "dots": the sign shows ten-frames and the cards numerals; "numeral": the other way round. */
  direction: "dots" | "numeral";
  target: number;
  cards: { n: number; fill: "rows" | "pairs"; covered: boolean; tilt: number }[];
  /** The creek in reading order: a card's place in `cards`, or a plant or animal. */
  creek: (number | string)[];
  words: Record<"sign" | "card" | "dots" | "leaf" | "creek" | "all" | "peek" | "check", string>;
}

/** Number Tags: count the creek animals and write the numeral. Answer: the number, `14`. */
export interface NumberTagGame extends GameBase {
  game: "numbertag";
  layout: "one" | "two" | "rows" | "pond";
  /** The animals in reading order. */
  things: { emoji: string; name: string }[];
  /** Row sizes (layout "rows" only). */
  rows?: number[];
  /** Each animal's place on the 5 by 5 pond (layout "pond" only). */
  spots?: number[];
  /** The kind to count, shown on the tag. */
  target: { emoji: string; name: string };
  words: Record<"group" | "tag" | "keys" | "erase" | "check" | "mark", string>;
}

/** Numeral Twins: draw a line from each number to the pond with that many fish. Answer: `number-fish` lines, `3-3+7-7`. */
export interface CreekTwinsGame extends GameBase {
  game: "creektwins";
  layout: "loose" | "frame";
  numbers: number[];
  /** `spots` places the fish of a loose pond on a grid of 4 by 3. */
  ponds: { n: number; spots: number[] }[];
  words: Record<"pad" | "pond" | "fish" | "numbers" | "ponds" | "joined" | "check", string>;
}

/** Make It Fair: change one plate until both friends have the same. Answer: the final count on the changed plate. */
export interface MakeFairGame extends GameBase {
  game: "makefair";
  treat: string;
  top: "mine" | "theirs";
  mine: { face: string; start: number; order: number[]; tight: boolean };
  theirs: { face: string; cells: number[]; tight: boolean };
  words: Record<"plateMine" | "plateTheirs" | "yours" | "keeps" | "say" | "add" | "take" | "count" | "added" | "taken" | "check", string>;
}

/** More, Fewer, Same Chute: send each raft by how the otter's side compares. Answer: one chute per raft, `more,same,fewer`. */
export interface MoreChuteGame extends GameBase {
  game: "morechute";
  rafts: {
    face: string;
    thing: string;
    otter: { size: "big" | "mid" | "small"; spots: { col: number; row: number; dx: number; dy: number }[] };
    beaver: { size: "big" | "mid" | "small"; spots: { col: number; row: number; dx: number; dy: number }[] };
  }[];
  words: Record<"say" | "done" | "more" | "same" | "fewer" | "otter" | "beaver" | "raft" | "belt" | "chutes" | "sent" | "back" | "check", string>;
}

/** Picnic Plates: share acorns until every plate holds its card's number. Answer: the count on each plate, `3,7,5`. */
export interface PicnicGame extends GameBase {
  game: "picnic";
  plates: { face: string; want: number; start: number; words: Record<"plate" | "card" | "add" | "take", string> }[];
  dots: boolean;
  cap: number;
  words: Record<"say" | "added" | "taken" | "check", string>;
}

/** Give Me Some: drop exactly the asked number of treats into an animal's basket. Answer: the count of each kind, `7` or `3,5`. */
export interface FeedBowlGame extends GameBase {
  game: "feedbowl";
  face: string;
  asks: { emoji: string; want: number; words: Record<"want" | "add" | "take", string> }[];
  dots: boolean;
  lid: boolean;
  cap: number;
  words: Record<"say" | "basket" | "peek" | "hide" | "added" | "taken" | "check", string>;
}

/** Leave Exactly: make animals hop off the boat until the asked number stays. Answer: the count left of each kind, `3` or `4,2`. */
export interface LeaveBoatGame extends GameBase {
  game: "leaveboat";
  riders: { emoji: string; want: number; words: Record<"want" | "off" | "back", string> }[];
  /** One entry per seat: the index of the rider kind sitting there. */
  seats: number[];
  dots: boolean;
  words: Record<"say" | "boat" | "water" | "left" | "returned" | "check", string>;
}

export interface BubbleTrailGame extends GameBase {
  game: "bubbletrail";
  bubbles: number[];
  /** One sum per row: a shown number and a step of +1 or -1; the child pops the new number. */
  rows: { start: number; step: number }[];
  dots: boolean;
  words: Record<"rows" | "pond" | "bubble" | "next" | "empty" | "more" | "less", string>;
}

export interface NextDoorGame extends GameBase {
  game: "nextdoor";
  /** The number plates on the path, all different. */
  plates: number[];
  /** Which of the three houses is numbered (0 left, 1 middle, 2 right), and its number. */
  given: number;
  shown: number;
  dots: boolean;
  words: Record<"street" | "path" | "plate" | "house" | "empty" | "left" | "middle" | "right" | "more", string>;
}

export interface OneStoneGame extends GameBase {
  game: "onestone";
  /** What to do: one more, one less, fit the stones to the changed sign, or undo what Otter did. */
  task: "more" | "less" | "match" | "undoMore" | "undoLess";
  /** The stones in the tower at the start, and the number the sign shows at the start. */
  now: number;
  sign: number;
  /** The number plates to hang; empty when the sign already shows the new number. */
  plates: number[];
  /** Only the top stone shows; the rest is wrapped, so it cannot be counted. */
  wrapped: boolean;
  words: Record<"tower" | "wrapped" | "add" | "take" | "added" | "taken" | "same" | "sign" | "plates" | "plate", string>;
}

/** Ducks Under the Leaf: count on from the number on the leaf. */
export interface LeafDucksGame extends GameBase {
  game: "leafducks";
  /** How many ducks are under the leaf. */
  hidden: number;
  /** Ducks on the creek, each to be given its number. */
  loose: number;
  /** The number stones, in the order they lie. */
  stones: number[];
  words: Record<"leaf" | "duck" | "stone" | "stones" | "creek", string>;
}

/** The Marble Bag: count back while marbles jump out of the bag one by one. Answer: the number left inside. */
export interface MarbleBagGame extends GameBase {
  game: "marblebag";
  /** Marbles in the bag before any of them moves. */
  start: number;
  /** Marbles that jump out. */
  out: number;
  /** The largest number on the pad. */
  max: number;
  words: Record<"bag" | "tag" | "out" | "marks" | "done" | "numbers" | "number" | "open" | "again" | "inside" | "empty", string>;
}

/** Frog Hops Back: tap the lily pads in backward order, from the frog's number down to the stop number. */
export interface FrogBackGame extends GameBase {
  game: "frogback";
  start: number;
  stop: number;
  /** The numbers on the pads, in the order they float. */
  pads: number[];
  /** Dots under each number (the first tier). */
  dots: boolean;
  words: Record<"pond" | "pad" | "hop", string>;
}

/** Rocket Countdown: one tap per number counting down; the screen goes dark and the child launches at zero. */
export interface RocketGame extends GameBase {
  game: "rocket";
  start: number;
  /** How many taps still show their number. */
  lit: number;
  /** The tap after which the rocket asks which number it is on. */
  checkAt: number;
  /** The biggest number on the answer pad. */
  top: number;
  maxTaps: number;
  words: Record<"next" | "launch" | "screen" | "dark" | "beep" | "again" | "ask" | "numbers" | "number", string>;
}

/** Creek Card Line: put the cards on the stones in counting order and make the lost ones. Answer: the line, "0-1-2". */
export interface CardLineGame extends GameBase {
  game: "cardline";
  stones: number;
  /** The cards left, jumbled. */
  cards: number[];
  dots: boolean;
  /** The biggest number on the card-making pad. */
  max: number;
  words: Record<"card" | "stone" | "make" | "making" | "small" | "big" | "waiting" | "line" | "picked", string>;
}

/** Creek Card Gap: tap where the row of cards jumps and give the lost number(s). Answer: the finished row, "0-1-2". */
export interface CardGapGame extends GameBase {
  game: "cardgap";
  /** The cards left, in counting order. */
  cards: number[];
  lost: number;
  /** Whether a card may be missing before the first or after the last. */
  ends: boolean;
  dots: boolean;
  /** The biggest number on the pad. */
  max: number;
  words: Record<"card" | "newCard" | "gap" | "number" | "numbers" | "row" | "pickGap" | "pickNumber" | "full", string>;
}

/** Track Repair: swap tiles until the track counts up and give the lost number. Answer: the verdict (`fixed`). */
export interface TrackFixGame extends GameBase {
  game: "trackfix";
  /** The track as the creek left it; -1 marks the lost tile. */
  tiles: number[];
  dots: boolean;
  /** The biggest number on the pad. */
  max: number;
  words: Record<"track" | "tile" | "hole" | "pad" | "number" | "picked" | "swapped", string>;
}

/** Frog Crown Fix: move the crowns onto the bigger (or smaller) numeral of each pair. Answer: the verdict (`right`). */
export interface CrownFixGame extends GameBase {
  game: "crownfix";
  /** The pairs as first shown; `crown` is the frog wearing it, or "none". */
  pairs: { a: number; b: number; crown: "a" | "b" | "none" }[];
  goal: "big" | "small";
  /** Tier 1 support: the number path from 0 to 10. */
  path: boolean;
  words: Record<"rule" | "how" | "pond" | "pair" | "left" | "rightFrog" | "crowned" | "given" | "taken" | "path", string>;
}

/** Beat the Number: pick every fish with a numeral bigger than the one(s) to beat. Answer: the verdict (`right`). */
export interface BeatFishGame extends GameBase {
  game: "beatfish";
  /** The otter's number, and the beaver's when there are two. */
  rivals: number[];
  fish: number[];
  /** Tier 1 support: the number path from 0 to 10. */
  path: boolean;
  words: Record<"rule" | "how" | "otter" | "beaver" | "creek" | "fish" | "picked" | "added" | "removed" | "path", string>;
}

/** Crocodile Mouth: turn mouths toward the bigger numeral, or fill the missing numeral. Answer: the verdict (`right`). */
export interface CrocMouthGame extends GameBase {
  game: "crocmouth";
  /** A slot of -1 is filled from `cards`; a mouth of "ask" is set by the child. */
  rows: { slots: number[]; mouths: ("left" | "right" | "shut" | "ask")[]; cards: number[] }[];
  /** Tier 1 support: the number path from 0 to 10. */
  path: boolean;
  words: Record<"rule" | "how" | "creek" | "row" | "question" | "number" | "croc" | "openLeft" | "openRight" | "shut" | "asleep" | "put" | "path", string>;
}

/** Pebble Split: move the stick, record both parts, find different ways. Answer: the verdict (`right`). */
export interface SplitStickGame extends GameBase {
  game: "splitstick";
  whole: number;
  /** How many different ways to keep. */
  want: number;
  /** The beaver's pebbles hide under a leaf. */
  hidden: boolean;
  /** Every way is wanted, so no empty lines show how many. */
  every: boolean;
  /** Pebbles left of the stick at the start. */
  start: number;
  words: Record<"rule" | "twice" | "how" | "otter" | "beaver" | "stick" |"left" | "right" | "keep" | "kept" | "hiddenPile" | "pile" | "and", string>;
}

/** Turtle Rafts: load two lily pads that make the whole, in different ways. Answer: the verdict (`right`). */
export interface TurtleRaftGame extends GameBase {
  game: "turtleraft";
  whole: number;
  /** How many different ways to load. */
  want: number;
  /** Every way is wanted, so no empty rafts show how many. */
  every: boolean;
  /** How a pad shows its number. */
  look: "turtles" | "dots" | "numbers";
  cards: number[];
  words: Record<"raft" | "pad" | "gone" | "turtle" | "turtles" | "climb" | "and" | "kept" | "how", string>;
}

/** Paint the Boats: paint a place in a line or a number of boats. Answer: the verdict (`right` or a slip). */
export interface PaintBoatsGame extends GameBase {
  game: "paintboats";
  count: number;
  flag: "left" | "right";
  jobs: { paint: "red" | "blue"; kind: "place" | "last" | "amount"; n: number }[];
  /** One card of words per job ("3rd boat", "3 boats"). */
  cards: string[];
  words: Record<"boat" | "red" | "blue" | "redPot" | "bluePot" | "flag" | "line", string>;
}

/** Two Hands: show a number with fingers on two hands, keep the way, find new ones. Answer: the verdict (`right`). */
export interface TwoHandsGame extends GameBase {
  game: "twohands";
  whole: number;
  /** How many different ways to keep. */
  want: number;
  /** Swapped hands are two different ways. */
  ordered: boolean;
  /** Every way is wanted, so no empty places show how many. */
  every: boolean;
  /** Fingers with counts and dots, fingers only, or hidden in mittens. */
  look: "counted" | "fingers" | "mittens";
  words: Record<"left" | "right" | "finger" | "mitten" | "more" | "less" | "keep" | "kept" | "and" | "way" | "sign" | "how", string>;
}

/** Beaver's Signs: repair the wrongly painted numbers. Answer: the verdict (`right` or a slip). */
export interface SignFixGame extends GameBase {
  game: "signfix";
  signs: { value: number; digits: { d: string; h: boolean; v: boolean }[] }[];
  /** The second tool under each sign, beside tapping a digit to flip it. */
  tool: "none" | "turn" | "swap";
  words: Record<"sign" | "dots" | "flip" | "turn" | "swap" | "digit" | "how", string>;
}

/** Duck Photos: put each photo of hatted ducks on a place sign, an amount sign or neither. Answer: the verdict. */
export interface DuckSignsGame extends GameBase {
  game: "ducksigns";
  count: number;
  place: number;
  many: number;
  /** The place sign says "last" rather than a numbered place. */
  last: boolean;
  photos: { flag: "left" | "right"; hats: number[] }[];
  signs: Record<"place" | "amount" | "none", string>;
  words: Record<"photo" | "ducks" | "flagLeft" | "flagRight" | "hats" | "photos" | "signs" | "hear" | "lang", string>;
  ariaLabel: string;
}

/** Creek race: put a place ribbon or a number card in each box. Answer: the verdict (`right` or a slip). */
export interface RaceJudgeGame extends GameBase {
  game: "racejudge";
  finish: "left" | "right";
  lanes: boolean;
  swimmers: { animal: string; x: number }[];
  /** `say` is the box's question, read aloud when the box is chosen. */
  slots: { marker: string; at: number; ask: "place" | "front" | "behind"; say: string; accepts: string[] }[];
  words: Record<"hear" | "lang" | "place" |"front" | "behind" | "empty" | "ribbon" | "number" | "ribbons" | "numbers" | "flag" | "flagLeft" | "flagRight" | "water" | "lane" | "swimmer" | "steps" | "boxes", string>;
  /** What each card shows, by card id. */
  cards: Record<string, string>;
  /** The word under each place ribbon ("first"). */
  names: Record<string, string>;
  ariaLabel: string;
}

/** Tide Takes Crabs: some crabs leave the sand with a wave. Answer: how many stay. */
export interface TideCrabsGame extends GameBase {
  game: "tidecrabs";
  /** "send": the child sends the crabs out. "watch": the wave takes them. "hidden": only the start number shows. */
  mode: "send" | "watch" | "hidden";
  total: number;
  take: number;
  /** The spots whose crab the wave takes. */
  gone: number[];
  /** The largest number button. */
  max: number;
  words: Record<
    "sea" | "sand" | "crab" | "send" | "back" | "swimmer" | "wave" | "again" | "dug" | "answer" | "take" | "leaves",
    string
  >;
}

/** Plus or Minus Bridge: one plank per change in the story. Answer: "p" (plus) or "m" (minus) per gap, in order. */
export interface SignBridgeGame extends GameBase {
  game: "signbridge";
  /** A big leaf hides the group, so only the ones coming or going show. */
  hidden: boolean;
  icon: string;
  start: number;
  /** Sentences hold "#" where the number goes. */
  opening: string;
  events: { dir: "join" | "leave"; moved: number; side: "left" | "right"; text: string }[];
  words: Record<"story" | "leaf" | "plus" | "minus" | "gap" | "empty" | "remove" | "replay" | "hear" | "how" | "lang", string>;
}

/** Sky Gate: light every picture that fits the gate's sign(s). Answer: the lit picture ids in order ("ac"). */
export interface SkyGateGame extends GameBase {
  game: "skygate";
  /** "fly": parrots come or go. "frames": before and after. "two": three frames for two signs. */
  mode: "fly" | "frames" | "two";
  gate: ("join" | "leave")[];
  /** `values` are the birds in all at each moment. */
  cards: { id: string; values: number[]; side: "left" | "right" }[];
  /** Sentences hold "#" where the number goes. */
  words: Record<"gate" | "plus" | "minus" | "then" | "picture" | "sit" | "in" | "out" | "first" | "next" | "last" | "replay" | "how", string>;
}

/** Story Match Lines: link each story picture to its number sentence. Answer: the sentence ids in story order, ";". */
export interface StoryLinesGame extends GameBase {
  game: "storylines";
  /** "move": left stay, right come or go. "after": left is first, right is then. */
  mode: "move" | "after";
  stories: { icon: string; join: boolean; left: number; right: number }[];
  sentences: { id: string; label: string }[];
  words: Record<"story" | "sentence" | "stories" | "sentences" | "how" | "sand" | "come" | "go" | "first" | "then" | "linked" | "free", string>;
}

/** Pier Signboard: write a picture story's number sentence with tiles. Answer: the sentence, "3 + 2 = 5". */
export interface SignboardGame extends GameBase {
  game: "signboard";
  /** "frames": a first and a next picture. "one": the next picture only. */
  mode: "frames" | "one";
  /** Whether the child places "=" too. */
  equals: boolean;
  join: boolean;
  /** The number at the start, and how many come or go. */
  a: number;
  b: number;
  icon: string;
  tiles: string[];
  words: Record<"story" | "first" | "next" | "sand" | "come" | "go" | "sign" | "box" | "empty" | "tile" | "how", string>;
}

/** Sketch in the Sand: draw the story with dots and crosses, then tap how many. Answer: "<dots>x<crossed>n<number>". */
export interface SketchGame extends GameBase {
  game: "sketch";
  shape: "join" | "leave" | "joinLeave" | "leaveJoin";
  /** The number sentence without its result. */
  sum: string;
  /** Dots already in the sand when the round starts. */
  prefilled: number;
  /** Places in the sand. */
  spots: number;
  icon: string;
  words: Record<"slate" | "how" | "first" | "spot" | "empty" | "dot" | "out" | "ask" | "answer", string>;
}

/** Finger Hands: act out a story on two hands, then tap how many. Answer: "<fingers after each part, "-">n<number>". */
export interface HandsGame extends GameBase {
  game: "hands";
  beats: { kind: "start" | "come" | "go"; n: number }[];
  /** Whether each group is pictured (and earlier ones hide behind a rock). */
  pictures: boolean;
  icon: string;
  /** The number sentence without its result. */
  sum: string;
  words: Record<"how" | "hands" | "finger" | "up" | "down" | "next" | "answer" | "rock" | "start" | "come" | "go" | "ask" | "things", string>;
}

/** Guess the Nibbles: fill the box with as many snacks as will be left. Answer: that number. */
export interface NibblesGame extends GameBase {
  game: "nibbles";
  /** "show": plate and bites show. "count": the monkey's number only. "lid": the plate is covered. */
  mode: "show" | "count" | "lid";
  total: number;
  take: number;
  /** The plate spots whose snack the monkey eats. */
  gone: number[];
  icon: string;
  /** How many snacks the guess box holds. */
  box: number;
  words: Record<"plate" | "lid" | "monkey" | "box" | "add" | "remove" | "holds" | "ate" | "snack", string>;
}

/** Fill the Ferry: call the friends that make 10 with those aboard, then name how many. Answer: "3" ("n4": full ferry, wrong name). */
export interface FerryGame extends GameBase {
  game: "ferry";
  /** "seats": a ten-frame of seats. "crowd": riders loose on deck. "flag": only the number aboard. */
  mode: "seats" | "crowd" | "flag";
  aboard: number;
  icon: string;
  /** The deck places (0 to 11) where riders stand. */
  deck: number[];
  words: Record<"ferry" | "seat" |"taken" | "empty" | "rider" | "flag" | "friend" | "ramp" | "onRamp" | "pier" | "call" | "how" | "full" | "ask" | "said" | "and" | "make", string>;
}

/** Fill the Ten Tray: put in the coins that make 10 with those in the tray. Answer: that number, such as "4". */
export interface TenTrayGame extends GameBase {
  game: "tentray";
  /** "fill": open tray, then say how many. "dark": seen, then shut. "lid": only the number on the lid. */
  mode: "fill" | "dark" | "lid";
  start: number;
  /** The places (0 to 9) holding a coin at first. */
  filled: number[];
  /** The most coins the slot takes. */
  drops: number;
  words: Record<"tray" | "place" | "coin" | "empty" | "lid" | "spare" | "shut" | "done" | "again" | "say" | "clink" | "how" | "look" | "ask" | "and" | "make", string>;
}

/** Shell Pair Pop: pop the shells that make 10. Answer: "1+9 3+7" plus any named partners, such as "8>2". */
export interface ShellPopGame extends GameBase {
  game: "shellpop";
  /** "pop": numbers with pearls. "spare": one shell has no partner. "one" / "all": name one / every missing partner. */
  mode: "pop" | "spare" | "one" | "all";
  shells: number[];
  /** The lonely shells whose partner the child names, in order. */
  asked: number[];
  words: Record<"beach" | "shell" | "picked" | "popped" | "how" | "none" | "askBefore" | "askAfter" | "number" | "make" | "and", string>;
}

/** Fact Fishing: catch the fish wearing each fact's hidden number. Answer: the three numbers, such as "3 1 4". */
export interface FactFishGame extends GameBase {
  game: "factfish";
  casts: {
    sign: "+" | "−";
    /** Which of first, second, result is hidden: the number to catch. */
    hide: 0 | 1 | 2;
    /** The other two numbers, in the order they appear in the fact. */
    shown: number[];
    /** The two numbers drawn as bubbles, or empty. */
    bubbles: number[];
    pond: number[];
  }[];
  words: Record<"how" | "fact" | "what" | "pond" | "fish" | "bucket" | "caught", string>;
}

export interface FactCratesGame extends GameBase {
  game: "factcrates";
  /** Cards in belt order. `shells` holds the fact's two numbers when it is acted out with shells, else it is empty. */
  cards: { text: string; shells: number[] }[];
  /** A numeral or a fact on each crate. */
  crates: string[];
  words: Record<"how" | "belt" | "front" | "shells" | "and" | "crossed" | "crate" | "back" | "empty", string>;
}

export type WorldGameScene = StepDialGame | PrintsGame |TunnelWagonGame |DepotTrainGame |KeyChestGame | SkyDialGame | TowerCopyGame | CopyShelfGame |PartyBagsGame | FairStampGame |DealOutGame |TeenTrainGame | FactCratesGame | FactFishGame |ShellPopGame |TenTrayGame |FerryGame |SignboardGame |StoryLinesGame |HandsGame |SketchGame |SkyGateGame |SignBridgeGame | NibblesGame | TideCrabsGame |LonelySockGame |GemDoorsGame |FixPairsGame |DancePairsGame |SignFixGame | RaceJudgeGame |DuckSignsGame |PaintBoatsGame |TwoHandsGame | TurtleRaftGame |SplitStickGame |CrocMouthGame |BeatFishGame |CrownFixGame |TrackFixGame |CardGapGame |CardLineGame |RocketGame |MarbleBagGame |LeafDucksGame | FrogBackGame | OneStoneGame |NextDoorGame |BubbleTrailGame |NumberTagGame | CreekTwinsGame | NumTraceGame | TeenWriteGame | HopChantGame | TensStairsGame |NumberHuntGame |LeaveBoatGame |FeedBowlGame |PicnicGame |MoreChuteGame |MakeFairGame |ZeroGateGame |PairUpGame | EmptyBasketGame |CottageSortGame | TrickyRowsGame | StillSameGame |ShellFlashGame |TenFlashGame |FireflyFlashGame |DotSnapGame |TouchOnceGame |LastTagGame |ShopkeeperGame |CoinShopGame | CoinPairsGame | TraceShapeGame | StreetHuntGame |SlideJoinGame | SeaGlassGame |JigFillGame |TowerUpGame | TiltTrayGame |SlideRampGame |FlatPostGame |SolidPondGame | SolidFlipGame | ToolPairsGame | FitMiddleGame | ParcelParadeGame | SizeTrainGame |NameTagsGame |LadybirdGame |BalloonsGame | HoopsGame | PenSticksGame |WalkSidesGame |OddShadowGame |ShapeStonesGame |ShapeRopesGame |ShapePosterGame | MarchGateGame |SorterBoxGame |ShapeBingoGame | GobblerGame | PitPairsGame | ZoomFlashGame | FairTrucksGame | FoldFlagGame | DoubleLanesGame | TwinRocketsGame | ScoopGame | JarGuessGame |GraphGardenGame | ShoePairsGame| TidyCartGame |PensGame | SignsGame |GateGame |LaundryGame |ToyBinsGame | CrittersGame | LanternGame | DubGame | StampGame | GiftGame |ParadeGame |BlockParadeGame | OrderFillGame |PickGame|SortGame | OrderGame | KeypadGame | TrayGame | ClockGame | HopGame | DuelGame | CatchGame | BeadsGame | AshoreGame | CoconutRaftGame | JobDocksGame| WordWagonsGame | GateSorterGame | StartLineGame | SeesawGame | SpringPadsGame | WindyGame | TipJugGame | CupMatchGame | ZoomToolGame | EchoGame | ClueLineupGame | WillItFitGame | SpellShapeGame |FibFinderGame
| FrogPondGame | HarbourScaleGame | TipCallGame | BridgesGame | SealSwimGame| StageGame | ToyRoomGame | CoinBeltGame | NameMoneyGame | CoinSwapGame | CoinRaceGame | CoinShelfGame
  | MapGapGame | NoteDriveGame | RoboRunGame |TeddyStonesGame |DanceMakerGame |WordBasketsGame | BallDropGame |BarrelGame| RobotCountGame | FruitBasketGame | CoinFreeGame |CoupleGame | LightsGame | MendGame | SpliceGame | RewindGame | BridgeHopGame | TagBasketsGame | EvenUpGame | SayTrayGame | ShowHowGame | PartyCupsGame | KitCheckGame | BridgeGame | WontFitGame | TowerFrameGame | ShutterGame | TellFlashGame | MixupGame | CaravanGame | SpotlightGame | TimeWordsGame | SunMoonGame | CalCornerGame | DayDoorsGame
| HowLongGame | DuneRaceGame | DayStonesGame | WeekSongGame | TornPageGame | FibGame | BatCaveGame | GrowTilesGame | TileOrderGame | MysteryHoopsGame | OwnRuleGame | CarrollCabinGame | HoopLassoGame | RowsEvenGame | DiceJumpGame | TenRallyGame | TankFramesGame | MirrorDominoGame | UndoDoublerGame | NearDetectiveGame | DoubleBaysGame | TowerClimbGame | FactGarageGame | GridCruiseGame | LiftMoveGame | LeapsGame | HopSplitGame| BackHopGame | CrateCrackGame | TensTwinGame | ShapeCartGame | TurnFitGame | TriRepairGame | SplitterGame | SolidBagGame | LabelFixGame | TideHoopsGame | SolidRainGame | PenCopyGame
  | RoadSortGame
  | PathBuildGame
  | RulerBridgeGame
  | StringTightGame
  | LengthLadderGame
  | HelperStickGame
  | CubeCountGame
  | CubePathGame
  | MindGapGame
  | ClipGuessGame
  | BigUnitGame
  | BalanceSayGame
  | CubeBalanceGame
  | MysteryParcelGame
  | WeighOffGame
  | PourShowGame
  | BottleStoryGame
  | FibFactGame;

/** Fib or Fact: stamp each spoken sentence against its picture. Answer: `fact` or `fib` per card, `,`-joined. */
export interface FibFactGame extends GameBase {
  game: "fibfact";
  cards: import("../../world-games/fibfact.js").FibCard[];
  words: Record<"how" | "fact" | "fib" | "card" | "r" | "b" | "y" | "water" | "down" | "up" | "level", string>;
}

/** Bottle Story: put picture and word cards in the order the water changes. Answer: card ids, `,`-joined. */
export interface BottleStoryGame extends GameBase {
  game: "bottlestory";
  story: import("../../world-games/bottlestory.js").BottleStory;
  /** The cards, jumbled. */
  cards: import("../../world-games/bottlestory.js").BottleCard[];
  /** A dashed line at the middle of each pictured bottle (not in the top tier). */
  halfMark: boolean;
  words: Record<"cards" | "strip" | "place" | "back" | "first" | "last" | "how", string>;
}

/** Pour Showdown: pour between containers to compare what they hold. Answer: `b`, or `b,a,c` (most first). */
export interface PourShowGame extends GameBase {
  game: "pourshow";
  mode: import("../../world-games/pourshow.js").PourMode;
  containers: import("../../world-games/pourshow.js").PourContainer[];
  /** Whether each pour is also written out. */
  captions: boolean;
  words: Record<"pour" | "choose" | "spill" | "room" | "first" | "log" | "spot", string>;
}

/** Weigh-Off: tag each balance with its cube count, then tip the big scale or order the things. Answer: `ok-L`, `ok-201`. */
export interface WeighOffGame extends GameBase {
  game: "weighoff";
  things: import("../../world-games/weighoff.js").WeighOffThing[];
  words: Record<"scale" | "stacks" | "tag" | "add" | "remove" | "down" | "level" | "choose" | "order" | "big", string>;
}

/** Mystery Parcel: find the box its balance clue allows. Answer: box ids joined by `+`. */
export interface MysteryParcelGame extends GameBase {
  game: "mysteryparcel";
  /** The known object everything is weighed against. */
  anchor: { id: string; emoji: string; name: string };
  /** The parcel's balance (the youngest tier); later tiers have `says` instead. */
  clue?: import("../../world-games/mysteryparcel.js").ParcelBalance;
  /** One short sentence that says how the parcel weighed. */
  says?: string;
  things: import("../../world-games/mysteryparcel.js").ParcelThing[];
  /** The parcel holds one box, and more than one may be possible: tick them all. */
  many: boolean;
  words: Record<string, string>;
}

/** Cube Scales: load identical cubes until the balance is level, then say the object's mass. Answer: `p4s4`. */
export interface CubeBalanceGame extends GameBase {
  game: "cubebalance";
  thing: import("../../world-games/cubebalance.js").CubeBalanceThing;
  /** The object's mass in cubes. */
  weight: number;
  /** Cubes that sit on the object's pan and stay there. */
  beside: number;
  /** Cubes on the other pan at the start. */
  start: number;
  words: Record<string, string>;
}

/** Finish the Sentence: read a two-pan balance and build the comparison it shows. Answer: `apple.h.pear`, two joined by `+`. */
export interface BalanceSayGame extends GameBase {
  game: "balancesay";
  /** Left pan, then right pan. */
  things: import("../../world-games/balancesay.js").BalanceThing[];
  tilt: import("../../world-games/balancesay.js").Tilt;
  /** The thing the sentence already starts with, when it is given. */
  pinned?: string;
  rows: number;
  /** The comparing word cards: h (heavier), l (lighter), e (balances). */
  phrases: Record<string, string>;
  words: Record<string, string>;
}

/** Big Block, Small Block: guess which block needs more (or same), lay both rows, count. Answer: both counts, or the slip. */
export interface BigUnitGame extends GameBase {
  game: "bigunit";
  /** Length of the ribbon in cm. */
  len: number;
  /** Where one block of each kind lies at the start: under the ribbon, or apart. */
  sample: "under" | "apart";
  units: import("../../world-games/bigunit.js").BigUnit[];
  words: Record<string, string>;
}

/** Clip Guess: flag a guess, lay clips, count them. Answer: the length, or the slip. */
export interface ClipGuessGame extends GameBase {
  game: "clipguess";
  thing: import("../../world-games/clipguess.js").ClipThingKey;
  name: string;
  /** Length of the thing in clips. */
  len: number;
  /** Screen pixels for one clip. */
  size: number;
  sample: "under" | "apart" | "none";
  /** The known thing shown when there is no single clip: its length in clips (0 when unused). */
  known: number;
  knownThing: import("../../world-games/clipguess.js").ClipThingKey;
  knownName: string;
  words: Record<"quay" | "one" | "clips" | "guess" | "flag" | "plant" | "myflag" | "lay" | "layone" | "take" | "count" | "tag", string>;
}

/** Mind the Gap: mend a badly laid row of clips. Places are in quarter clips. Answer: the length, or the fault. */
export interface MindGapGame extends GameBase {
  game: "mindgap";
  thing: import("../../world-games/mindgap.js").GapThingKey;
  name: string;
  /** Length of the thing in clips. */
  len: number;
  board: number;
  /** The worker's row: where each clip lies. */
  clips: number[];
  /** Dashed lines: 2 at both ends of the thing, 0 none. */
  guides: number;
  tags: number;
  words: Record<"quay" | "worker" | "rule" | "how" | "clip" | "left" | "right" | "add" | "remove" | "reset" | "tags" | "tag", string>;
}

/** Cube Path: lay cubes end to end along a thing. Places are in quarter cubes. Answer: the length, or the fault. */
export interface CubePathGame extends GameBase {
  game: "cubepath";
  thing: import("../../world-games/cubepath.js").PathThingKey;
  name: string;
  start: number;
  /** Length of the thing in cubes. */
  len: number;
  board: number;
  first: number;
  drops: number[];
  /** Dashed lines: 2 at both ends of the thing, 1 at its start only, 0 none. */
  guides: number;
  tags: number;
  words: { quay: string; rule: string; take: string; cube: string; left: string; right: string; back: string; tags: string; tag: string };
}

/** Count the Cubes: things lie along a row of identical cubes; `start` and `len` are in cubes. Answer: the length. */
export interface CubeCountGame extends GameBase {
  game: "cubecount";
  row: number;
  things: import("../../world-games/cubecount.js").CubeThing[];
  /** Dashed lines at both ends of each thing. */
  guides: boolean;
  /** The number tags offered run from 1 to this. */
  tags: number;
  words: { quay: string; cube: string; off: string; tags: string; tag: string };
}

/** Turbo tens swap: swap ones cubes for ten-rods and derive the tens fact. Answer: `30|70|100`, `70` or `4|6|10|60`. */
export interface TensTwinGame extends GameBase {
  game: "tenstwin";
  mode: "swap" | "build" | "twin";
  sign: "+" | "−";
  /** The little fact as read, or empty when the child has to write it. */
  fact: number[];
  /** The sizes of the two cube groups of the little fact. */
  parts: number[];
  /** The tens sentence; 0 marks a number the child fills. */
  tens: number[];
  words: Record<"cube" | "rod" | "rods" | "addRod" | "takeRod" | "box" | "empty" | "key" | "erase" | "little" | "tens" | "gap", string>;
}

/** Crack the Crate of Ten: load loose chicks, open a crate for the rest, write what stays. Answer: `right`, or the slip. */
export interface CrateCrackGame extends GameBase {
  game: "cratecrack";
  a: number;
  b: number;
  /** "see": every chick drawn; "dark": the open crate hides its chicks; "numbers": both parts are written. */
  mode: "see" | "dark" | "numbers";
  words: Record<"pen" | "loose" | "crate" | "open" | "openCrate" | "inside" | "dark" | "truck" | "back" | "more" | "less" | "first" | "second" | "left" | "empty" | "digit" | "erase" | "keys" | "slots", string>;
}

/** Turbo Hopscotch: split b so hop 1 stops on the next ten after a, then write where hop 2 ends. Answer: `right`, or the slip. */
/** Back Over Ten Hop: set two hops back and write where they end. Answer: `right`, or the name of the slip. */
export interface BackHopGame extends GameBase {
  game: "backhop";
  a: number;
  b: number;
  /** The flag is blank: the child writes the ten too. */
  findTen: boolean;
  /** The small squares of the path are drawn (the youngest tier). */
  squares: boolean;
  words: Record<"path" | "start" | "flag" | "end" | "ten" | "hop1" | "hop2" | "more" | "less" | "empty" | "digit" | "erase" | "keys" | "slots", string>;
}

/** Cheetah Leaps: a big hop and a small hop make the second number. Answer: `right`, or the slip. */
export interface LeapsGame extends GameBase {
  game: "leaps";
  a: number;
  b: number;
  sub: boolean;
  /** Only the tens-and-ones split counts. */
  exact: boolean;
  words: Record<"track" | "start" | "big" | "small" | "forward" | "back" | "land1" | "land2" | "empty" | "digit" | "erase" | "keys", string>;
}

export interface HopSplitGame extends GameBase {
  game: "hopsplit";
  a: number;
  b: number;
  /** The big square is blank: the child writes its number too. */
  findTen: boolean;
  /** The small squares of the path are drawn (the youngest tier). */
  squares: boolean;
  words: Record<"path" | "start" | "big" | "end" | "ten" | "hop1" | "hop2" | "total" | "empty" | "digit" | "erase" | "keys" | "slots", string>;
}

/** Which Lift Moved?: tap what the red lift did, then write the blue lift's floor. Answer: `right`, or the slip. */
export interface LiftMoveGame extends GameBase {
  game: "liftmove";
  /** The red lift's floor before and after it moved. */
  before: number;
  after: number;
  /** The blue lift's written floor: where it starts, or (with `back`) where it stopped. */
  shown: number;
  back: boolean;
  /** The moves on the cards, such as 10 or -1. */
  cards: number[];
  /** Floors are also drawn as ten rods and cubes (the youngest tier). */
  blocks: boolean;
  words: Record<"red" | "blue" | "before" | "after" | "start" | "end" | "up" | "down" | "cards" | "floor" | "erase" | "mine", string>;
}

/** Hundred Grid Cruise: steer a boat on a foggy hundred chart and write its number. Answer: `right`, or the slip. */
export interface GridCruiseGame extends GameBase {
  game: "gridcruise";
  /** The number of the boat's first square. */
  start: number;
  /** The move wanted: 1 is one row down, -1 one row up. */
  rows: number;
  /** Whether the boat's first row is written (the youngest tier). */
  showRow: boolean;
  /** Whether the first square is where a trip ended (the top tier). */
  arrived: boolean;
  words: Record<"grid" | "boat" | "up" | "down" | "left" | "right" | "number" | "erase" | "fog" | "arrived", string>;
}

/** Fact Family Garage: open every door whose fact uses the triangle's three numbers. Answer: the open door ids. */
export interface FactGarageGame extends GameBase {
  game: "factgarage";
  whole: number;
  /** The two bottom corners, as shown; the hidden part is "?". */
  parts: string[];
  /** The addition to think of (youngest tier), else empty. */
  helper: string;
  doors: { id: string; text: string }[];
  words: { triangle: string; doors: string };
}

/** Climb the Gap: two ladders up a tower (to 10, then to the top) and the whole climb. Answer: `right`, or the slip. */
export interface TowerClimbGame extends GameBase {
  game: "towerclimb";
  /** The number taken away (bottom floor) and the number it is taken from (top floor). */
  low: number;
  high: number;
  /** False when the two end floors are blank. */
  floors: boolean;
  /** True when each chosen ladder is drawn rung by rung. */
  rungs: boolean;
  words: Record<"tower" | "first" | "second" | "total" | "rest" | "rungs", string>;
}

/** Near Double Bays: park each sum at its nearby double and tag the step. Answer: `right`, or the name of the slip. */
export interface DoubleBaysGame extends GameBase {
  game: "doublebays";
  /** The numbers that are doubled, in a row; each sign shows the double fact (`6 + 6`), not its total. */
  bays: number[];
  /** With `ask: "missing"` the number `b` is hidden and the total is shown. */
  cars: { a: number; b: number }[];
  ask: "total" | "steps" | "missing";
  words: Record<"car" | "bay" | "cars" | "bays" | "oneMore" | "oneLess" | "doubleValue" | "total" | "number" | "pickCar" | "pickBay" | "pickStep" | "pickDouble" | "pickTotal" | "pickMissing", string>;
}

/** Near Double Detective: tap the note with the wrong total and fix it. Answer: `right`, or the name of the slip. */
export interface NearDetectiveGame extends GameBase {
  game: "neardetective";
  /** `double` and `more` are the note's clue; absent when the child writes it. */
  notes: { a: number; b: number; shown: number; double?: number; more?: boolean }[];
  /** Tyre rows showing each clue (the youngest tier). */
  picture: boolean;
  words: Record<"more" | "less" | "note" | "total" | "double" | "oneMore" | "oneLess" | "notes" | "pickTotal" | "pickDouble" | "pickStep" | "blank", string>;
}

/** Undo the Doubler: flip each machine's lever and pick what went in. Answer: `right`, or the name of the slip. */
export interface UndoDoublerGame extends GameBase {
  game: "undodoubler";
  /** The machines in the order the number went through them. */
  machines: ("double" | "halve")[];
  out: number;
  /** A number sentence under the belt (the youngest tier). */
  support: boolean;
  words: Record<"double" | "halve" | "doubles" | "halves" | "halfOf" | "lever" | "numberIn" | "lever1" | "lever2" | "middle" | "start" | "out" | "belt", string>;
}

/** Mirror Dominoes: dial the numbers of a domino with two matching halves. Answer: `right`, or the name of the slip. */
export interface MirrorDominoGame extends GameBase {
  game: "mirrordomino";
  /** "pips": tyres drawn; "plain": numbers only; "chain": two linked dominoes. */
  mode: "pips" | "plain" | "chain";
  kind: "double" | "half";
  /** The number printed: the half to double, or the whole to halve. */
  given: number;
  words: Record<
    "mirror" | "whole" | "left" | "right" | "topWhole" | "bottomWhole" | "bottomHalf" | "topHalf" | "domino" | "top" | "bottom" | "tyres" | "double" | "halfOf" | "nextDouble" | "nextHalf",
    string
  >;
}

/** Tank Ten Frames: fill tank A to 10 from tank B, then finish the sum. Answer: `right`, or the name of the slip. */
export interface TankFramesGame extends GameBase {
  game: "tankframes";
  a: number;
  b: number;
  /** "move": cans go across; "mark": cans are only marked; "pump": tank B is closed. */
  mode: "move" | "mark" | "pump";
  /** The empty places of tank A, 0 to 9. */
  holes: number[];
  words: Record<"tankA" | "tankB" | "cans" | "cell" | "back" | "pump" | "stay" | "all" | "closed", string>;
}

/** Ten Card Rally: fill a card up to 10, add what is left. Answer: `right`, or the name of the slip. */
export interface TenRallyGame extends GameBase {
  game: "tenrally";
  cards: [number, number];
  /** Whether the child picks which card to start from. */
  choose: boolean;
  /** Whether the cards also show their dots (first one in a ten frame). */
  frames: boolean;
  words: Record<"route" | "hand" | "fan" | "start" | "card" | "flag" | "dots" | "empty", string>;
}

/** Turbo Dice Jump: start at the sign's number, hop once per die dot, tap the landing. Answer: `<on|back>:<hops>:<landing>`. */
export interface DiceJumpGame extends GameBase {
  game: "dicejump";
  /** The number on the road sign, where the car waits. */
  start: number;
  /** The die face, 1 to 6. */
  die: number;
  /** Whether the sum is written die first (`3 + 9`). */
  dieFirst: boolean;
  sign: string;
  /** Whether the road keeps a mark for each hop (not in the top tier). */
  marks: boolean;
  words: Record<"sum" | "die" | "plate" | "on" | "back" | "land" | "road" | "pad", string>;
}

/** Make Your Own Rule: sort kites by one property and sign the hoops. Answer: `right`, or the slip. */
export interface OwnRuleGame extends GameBase {
  game: "ownrule";
  kites: RuleKite[];
  /** Sign cards: id `trait:value`. */
  cards: { id: string; text: string }[];
  goal: RuleGoal;
  /** Whether a sign can say "not" (not in the youngest tier). */
  negation: boolean;
  words: Record<"shelf" | "cards" | "hoop1" | "hoop2" | "put" | "hang" | "back" | "not" | "notName", string>;
}

/** A balloon of Mystery Hoops. */
export interface HoopBalloon {
  id: string;
  name: string;
  colour: string;
  shape: string;
  size: string;
  dots: string;
}

/** Mystery Hoops: sort new balloons by the secret rule and name it. Answer: `right`, or the slip. */
export interface MysteryHoopsGame extends GameBase {
  game: "mysteryhoops";
  /** Examples that follow the rule, and examples that do not. */
  shownA: HoopBalloon[];
  shownB: HoopBalloon[];
  fresh: HoopBalloon[];
  /** Rule cards: id `trait:value`. */
  signs: { id: string; text: string }[];
  rule: string;
  words: Record<"headA" | "headB" | "hoopA" | "hoopB" | "put" | "back" | "tray" | "signs" | "not", string>;
}

/** One badge in Carroll Cabin. `start` is the box a helper already put it in. */
export interface CabinBadge {
  id: string;
  colour: string;
  shape: string;
  stripes: string;
  size: string;
  start?: string;
}

/** One side of the Carroll table: a property, its two heading words, and which of them is shown first. */
export interface CabinAxis {
  trait: "colour" | "shape" | "stripes" | "size";
  value: string;
  yesFirst: boolean;
  yes: string;
  no: string;
}

/** A token lying still on the lawn of Hoop Lasso. */
export interface LassoToken {
  id: string;
  col: number;
  row: number;
  colour: string;
  shape: string;
  stripes: string;
  size: string;
}

/** One hoop of Hoop Lasso: the property on its sign and where it first lies (its top-left square). */
export interface LassoHoop {
  trait: "colour" | "shape" | "stripes" | "size";
  value: string;
  /** The sign asks for every other kind. */
  not: boolean;
  sign: string;
  start: [number, number];
}

/** Hoop Lasso: move two hoops until each holds exactly the tokens that fit its sign. Answer: `right`, or the slip. */
export interface HoopLassoGame extends GameBase {
  game: "hooplasso";
  tokens: LassoToken[];
  hoops: LassoHoop[];
  /** Whether tokens come in two sizes (size is then part of a token's name). */
  sized: boolean;
  words: Record<string, string>;
}

/** Carroll Cabin: put each badge in the box that fits both headings. Answer: `right`, or the slip. */
export interface CarrollCabinGame extends GameBase {
  game: "carrollcabin";
  /** Headings on the side (rows) and on top (columns). */
  down: CabinAxis;
  across: CabinAxis;
  badges: CabinBadge[];
  /** Whether badges come in two sizes (size is then part of a badge's name). */
  sized: boolean;
  words: Record<string, string>;
}

/** Tile Shop Order: pack the tiles for a later shape and say how the pattern grows. Answer: `right`, or the slip. */
export interface TileOrderGame extends GameBase {
  game: "tileorder";
  /** The drawn shapes, as [column, row from the bottom] tiles in one shared frame. */
  figures: { n: number; tiles: [number, number][] }[];
  add: number;
  target: number;
  step: number;
  third: number;
  fourth: number;
  /** Shape 2 is not drawn (the top tier). */
  gap: boolean;
  /** Mark the newest tiles of shapes 2 and 3 (the youngest tier). */
  mark: boolean;
  max: number;
  growths: number[];
  words: Record<"shape" | "order" | "box" | "one" | "five" | "back" | "adds" | "tiles" | "hidden", string>;
}

/** Growing Staircase: build a later step of a tile shape and say what each step adds. Answer: `right`, or the slip. */
export interface GrowTilesGame extends GameBase {
  game: "growtiles";
  /** Steps 1 to 3 as [column, row from the bottom] tiles, in one shared frame. */
  figures: [number, number][][];
  before: [number, number][];
  target: [number, number][];
  step: number;
  add: number;
  /** Mark the newest tiles of steps 2 and 3 (the youngest tier). */
  mark: boolean;
  board: number;
  words: { step: string; build: string; adds: string; tiles: string; row: string; col: string; hidden: string };
}

/** Hidden Start: run a cave story backwards.Answer: the missing number (at the start, or the number that left). */
export interface BatCaveGame extends GameBase {
  game: "batcave";
  mode: "out" | "in" | "gone";
  critter: "bat" | "crab";
  icon: string;
  /** Draw every animal of the story (the youngest tier). */
  draw: boolean;
  /** The cave cannot be rewound: the child picks a number stone. */
  dark: boolean;
  max: number;
  /** How many are in the cave when the story ends. */
  now: number;
  /** How many went in or out; absent when that is the question. */
  moved?: number;
  /** How many there were at first; only when `moved` is the question. */
  before?: number;
  words: Record<"first" | "then" | "last" | "out" | "cameIn" | "cave" | "outside" | "sendIn" | "sendOut" | "stone" | "how" | "replay" | "ends", string>;
}

/** Fib Finder: tap the false sentence, then give the number that makes it true. Answer: `card:number`. */
export interface FibGame extends GameBase {
  game: "fib";
  puppet: string;
  cards: { id: string; tokens: string[]; fix: number }[];
  /** The biggest number stone. */
  max: number;
  /** Counting dots under the numbers (the youngest tier). */
  dots: boolean;
  words: Record<"card" | "cards" | "number" | "numbers" | "how", string>;
}

/** One picture card of the Now Spotlight. */
export interface SpotlightCard {
  id: string;
  emoji: string;
  name: string;
}

/** Now Spotlight: lay events before, at or after "now". Answer: one of `b`, `n`, `l` per card, `,`-joined. */
export interface SpotlightGame extends GameBase {
  game: "spotlight";
  cards: SpotlightCard[];
  /** What happens now; absent when the child has to find it. */
  now?: SpotlightCard;
  /** The cards already known to be before and later; only when `now` is absent. */
  pins?: { b: SpotlightCard; l: SpotlightCard };
  words: { hand: string; b: string; n: string; l: string; toB: string; toN: string; toL: string; back: string; pinned: string };
}

/** One picture of a moment in the Camel Word Trail. */
export interface TimeWordsMoment {
  emoji: string;
  name: string;
}

/** Camel Word Trail: drop before, after, now or later into sentences. Answer: one word per sentence, `,`-joined. */
export interface TimeWordsGame extends GameBase {
  game: "timewords";
  /** The day in order with the camel on one moment; empty when the child keeps the day in their head. */
  path: (TimeWordsMoment & { now: boolean })[];
  now: TimeWordsMoment;
  lines: { kind: "order" | "when"; a: TimeWordsMoment; b?: TimeWordsMoment; lead: string; tail: string }[];
  words: Record<"lang" | "before" | "after" | "now" | "later" | "bank" | "gap" | "hear" | "blank" | "path" | "camel", string>;
}

/** Puzzle Try Again: a piece that did not fit is turned, flipped or moved until it does. Answer `hole:shape`, or "same". */
export interface WontFitGame extends GameBase {
  game: "wontfit";
  start: [number, number][];
  holes: [number, number][][];
  /** The hole the piece has already failed in. */
  first: number;
  turn: boolean;
  flip: boolean;
  words: Record<"piece" | "hole" | "turn" | "flip" | "tried" | "no" | "again" | "yes", string>;
}

/** Bridge Builder: rebuild a fallen bridge another way. Answer `planks/posts`, for example `3-2/3b`. */
export interface BridgeGame extends GameBase {
  game: "bridge";
  width: number;
  spots: { at: number; ground: "rock" | "mud" }[];
  tray: number[];
  sticks: number;
  blocks: number;
  fallen: { planks: number[]; posts: { at: number; kind: "stick" | "block" }[] };
  words: Record<"old" | "mine" | "tray" | "plank" | "spot" | "rock" | "mud" | "none" | "stick" | "block" | "test", string>;
}
