import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, keypadAsk, opts, pick, pickAsk, ri, sortRound, type Ask, type Level } from "./common.js";
import { gobblerMeal } from "./gobbler.js";
import { marchGate } from "./marchgate.js";
import { oddShadow } from "./oddshadow.js";
import { shapeBingo } from "./shapebingo.js";
import { shapePoster } from "./shapeposter.js";
import { shapeRopes } from "./shaperopes.js";
import { shapeStones } from "./shapestones.js";
import { sorterBox } from "./sorterbox.js";
import { walkSides } from "./walksides.js";
import { penSticks } from "./pensticks.js";
import { cornerBalloons } from "./balloons.js";
import { hoopsRound } from "./hoops.js";
import { ladybirdStop } from "./ladybird.js";
import { nameTags } from "./nametags.js";
import { solidFlip } from "./solidflip.js";
import { solidPond } from "./solidpond.js";
import { flatPost } from "./flatpost.js";
import { slideRamp } from "./slideramp.js";
import { tiltTray } from "./tilttray.js";
import { towerUp } from "./towerup.js";
import { jigFill } from "./jigfill.js";
import { seaGlass } from "./seaglass.js";
import { slideJoin } from "./slidejoin.js";
import { streetHunt } from "./streethunt.js";
import { traceShape } from "./traceshape.js";
import { spellShape } from "./spellshape.js";
import { shapeCart } from "./shapecart.js";
import { turnFit } from "./turnfit.js";
import { tideHoops } from "./tidehoops.js";
import { triRepair } from "./trirepair.js";
import { houseSplitter } from "./splitter.js";
import { solidBag } from "./solidbag.js";
import { solidRain } from "./solidrain.js";
import { labelFix } from "./labelfix.js";
import { penCopy } from "./pencopy.js";
import { roadSort } from "./roadsort.js";
import { pathBuild } from "./pathbuild.js";
import { rulerBridge } from "./rulerbridge.js";
import { stringTight } from "./stringtight.js";
import { worldGameDefiner } from "./defineGame.js";

// Geomeria (shapes and angles): lands of triangles, cubes, mirrors and angles. Pictures are text glyphs, emoji
// and clear descriptions. One generator per family; the activity picks the family and its settings.

export type GeoSpec =
  | { world: "geo"; family: "gobbler" }
  | { world: "geo"; family: "shapebingo" }
  | { world: "geo"; family: "sorterbox" }
  | { world: "geo"; family: "marchgate" }
  | { world: "geo"; family: "shapeposter" }
  | { world: "geo"; family: "shaperopes" }
  | { world: "geo"; family: "shapestones" }
  | { world: "geo"; family: "oddshadow" }
  | { world: "geo"; family: "walksides" }
  | { world: "geo"; family: "pensticks" }
  | { world: "geo"; family: "balloons" }
  | { world: "geo"; family: "ladybird" }
  | { world: "geo"; family: "nametags" }
  | { world: "geo"; family: "solidflip" }
  | { world: "geo"; family: "solidpond" }
  | { world: "geo"; family: "flatpost" }
  | { world: "geo"; family: "slideramp" }
  | { world: "geo"; family: "tilttray" }
  | { world: "geo"; family: "towerup" }
  | { world: "geo"; family: "jigfill" }
  | { world: "geo"; family: "seaglass" }
  | { world: "geo"; family: "slidejoin" }
  | { world: "geo"; family: "streethunt" }
  | { world: "geo"; family: "traceshape" }
  | { world: "geo"; family: "hoops" }
  | { world: "geo"; family: "spellshape" }
  | { world: "geo"; family: "shapecart" }
  | { world: "geo"; family: "turnfit" }
  | { world: "geo"; family: "tidehoops" }
  | { world: "geo"; family: "trirepair" }
  | { world: "geo"; family: "splitter" }
  | { world: "geo"; family: "solidbag" }
  | { world: "geo"; family: "solidrain" }
  | { world: "geo"; family: "labelfix" }
  | { world: "geo"; family: "pencopy" }
  | { world: "geo"; family: "roadsort" }
  | { world: "geo"; family: "pathbuild" }
  | { world: "geo"; family: "rulerbridge" }
  | { world: "geo"; family: "stringtight" }
  | { world: "geo"; family: "flat"; kind: "name" | "rect" | "match" | "sides" | "corners" | "curvedSort" | "triangle" | "around" | "build" | "solid" | "flatSolid" | "rollStack" }
  | { world: "geo"; family: "props"; kind: "polyName" | "polyCount" | "clues" | "oddOne" | "solidCount" | "nPrism" | "rows" | "sortProps" }
  | { world: "geo"; family: "sym"; kind: "lines" | "symSort" }
  | { world: "geo"; family: "angle"; kind: "type" | "compare" | "read" | "line" | "point" | "tri" | "quad" | "vert" | "pairs" | "parallel" | "chain" | "reason" | "reasonCheck" | "right" }
  | { world: "geo"; family: "lines"; kind: "relation" | "family" | "direction" | "segment" | "collinear" | "straightSort" }
  | { world: "geo"; family: "tri"; kind: "sides" | "angles" | "sortSides" | "sortAngles" | "ineq" | "limit" | "congruent" | "rigid" }
  | { world: "geo"; family: "circ"; kind: "parts" | "flip" | "compass" | "box" }
  | { world: "geo"; family: "solid"; kind: "net" | "views" | "total" }
  | { world: "geo"; family: "quad"; kind: "hierarchy" | "regular" | "lean" | "parts" | "equalParts" | "equalArea" | "diagonals" };

const uniq = <T>(items: T[]): T[] => [...new Set(items)];
const text = (t: string) => ({ kind: "text", text: t });
const key = (rng: Rng, answer: number, prompt: string, vars: Ask["vars"], expr: string, config: Parameters<typeof keypadAsk>[5] = {}): Ask => keypadAsk(rng, answer, prompt, vars, expr, { maxLen: 5, ...config });

function distinct(correct: string, candidates: string[], count: number, fill: (k: number) => string): string[] {
  const out: string[] = [];
  for (const c of candidates) if (c !== correct && !out.includes(c) && out.length < count) out.push(c);
  for (let k = 1; out.length < count && k < 400; k++) {
    const f = fill(k);
    if (f !== correct && !out.includes(f)) out.push(f);
  }
  return out;
}
const numPick = (rng: Rng, correct: number, near: number[], prompt: string, vars: Ask["vars"], picture?: unknown, suffix = ""): Ask =>
  pickAsk(rng, `${correct}${suffix}`, distinct(`${correct}${suffix}`, near.filter((n) => n >= 0).map((n) => `${n}${suffix}`), 3, (k) => `${correct + k * 5}${suffix}`), prompt, vars, picture);
const yesNo = (rng: Rng, yes: boolean, prompt: string, vars: Ask["vars"], picture?: unknown): Ask => pickAsk(rng, yes ? "§ge.yes" : "§ge.no", [yes ? "§ge.no" : "§ge.yes"], prompt, vars, picture);

// ---------------------------------------------------------------- flat and solid shapes

const GLYPH: Record<string, string> = { circle: "●", triangle: "▲", square: "■", rectangle: "▬", hexagon: "⬢", pentagon: "⬟", oval: "⬬" };
const SIDES: Record<string, number> = { circle: 0, oval: 0, triangle: 3, square: 4, rectangle: 4, pentagon: 5, hexagon: 6 };
const names = (l: Level): string[] => (l.tier <= 1 && l.lv <= 0 ? ["circle", "triangle", "square"] : l.tier <= 2 ? ["circle", "triangle", "square", "rectangle", "hexagon"] : ["circle", "triangle", "square", "rectangle", "hexagon", "pentagon"]);
const SOLIDS: Record<string, string> = { cube: "🧊", sphere: "⚽", cylinder: "🥫", cone: "🍦", box: "📦" };
const AROUND: [string, string][] = [["⚽", "circle"], ["🍕", "triangle"], ["🪟", "square"], ["🚪", "rectangle"], ["🕐", "circle"], ["📺", "rectangle"], ["🧀", "triangle"], ["🎲", "square"]];

function flat(rng: Rng, l: Level, kind: string): Ask {
  const pool = names(l);
  const shapeName = pick(rng, pool);
  const label = (n: string): string => `§ge.n.${n}`;
  switch (kind) {
    case "name":
      return pickAsk(rng, label(shapeName), pool.filter((n) => n !== shapeName).slice(0, 3).map(label), "nameShape", {}, text(GLYPH[shapeName]!));
    case "rect": {
      const isRect = rng() < 0.5;
      const glyph = isRect ? pick(rng, ["▬", "▮", "■"]) : pick(rng, ["▲", "●", "⬢", "⬟"]);
      return yesNo(rng, isRect, "isRect", {}, text(glyph));
    }
    case "match": {
      const target = shapeName;
      const wrong = Object.keys(GLYPH).filter((n) => n !== target).slice(0, 6);
      return pickAsk(rng, GLYPH[target]!, shuffle(rng, wrong).slice(0, 3).map((n) => GLYPH[n]!), "matchShape", { $n: `ge.n.${target}` });
    }
    case "sides": {
      const n = pick(rng, pool.filter((p) => SIDES[p]! > 0));
      const answer = SIDES[n]!;
      return numPick(rng, answer, [answer + 1, answer - 1, answer + 2, 0], "countSides", {}, text(GLYPH[n]!));
    }
    case "corners": {
      const n = pick(rng, pool);
      const answer = SIDES[n]!;
      return numPick(rng, answer, [answer + 1, answer - 1, answer + 2, 1], SIDES[n] === 0 ? "countCornersCurved" : "countCorners", {}, text(GLYPH[n]!));
    }
    case "curvedSort": {
      const chosen = shuffle(rng, ["circle", "oval", "triangle", "square", "rectangle", "hexagon"]).slice(0, byTier(l.tier, 4, 5, 6));
      return sortRound(chosen.map((n) => ({ id: n, label: GLYPH[n]! })), [{ id: "corners", label: "§ge.hasCorners", icon: "📐" }, { id: "curved", label: "§ge.curvedOnly", icon: "🌀" }], (id) => (SIDES[id] === 0 ? "curved" : "corners"), "curvedSort");
    }
    case "triangle": {
      const answer = "§ge.tri3";
      return pickAsk(rng, answer, ["§ge.tri4", "§ge.tri0", "§ge.tri5"], "whatTriangle", {}, text("▲"));
    }
    case "around": {
      const [emoji, n] = pick(rng, AROUND);
      return pickAsk(rng, label(n), pool.concat(["circle", "triangle", "square", "rectangle"]).filter((p, i, a) => p !== n && a.indexOf(p) === i).slice(0, 3).map(label), "aroundShape", {}, text(emoji));
    }
    case "build": {
      const recipes: [string, string, string][] = [["▲ + ▲", "square", "triangle"], ["■ + ■", "rectangle", "square"], ["▲ + ▲ + ▲ + ▲", "square", "triangle"]];
      const [expr, answer] = pick(rng, recipes.slice(0, 2));
      return pickAsk(rng, label(answer), ["circle", "triangle", "square", "rectangle", "hexagon"].filter((n) => n !== answer).slice(0, 3).map(label), "buildShape", {}, text(expr));
    }
    case "solid": {
      const s = pick(rng, Object.keys(SOLIDS));
      return pickAsk(rng, `§ge.sol.${s}`, Object.keys(SOLIDS).filter((x) => x !== s).slice(0, 3).map((x) => `§ge.sol.${x}`), "nameSolid", {}, text(SOLIDS[s]!));
    }
    case "flatSolid": {
      const flatPick = shuffle(rng, ["circle", "triangle", "square", "rectangle"]).slice(0, 2).map((n) => GLYPH[n]!);
      const solidPick = shuffle(rng, Object.values(SOLIDS)).slice(0, byTier(l.tier, 2, 3, 3));
      const items = [...flatPick, ...solidPick].map((g) => ({ id: g, label: g }));
      return sortRound(shuffle(rng, items), [{ id: "flat", label: "§ge.flatShape", icon: "📄" }, { id: "solid", label: "§ge.solidShape", icon: "🧊" }], (id) => (flatPick.includes(id) ? "flat" : "solid"), "flatSolid");
    }
    default: {
      const roll = ["⚽", "🌍", "🥫", "🍊"];
      const stack = ["🧊", "📦", "🧱", "📚"];
      const chosen = [...shuffle(rng, roll).slice(0, 2), ...shuffle(rng, stack).slice(0, byTier(l.tier, 2, 3, 3))];
      return sortRound(shuffle(rng, chosen.map((g) => ({ id: g, label: g }))), [{ id: "roll", label: "§ge.rolls", icon: "↪️" }, { id: "stack", label: "§ge.stacks", icon: "🏗️" }], (id) => (roll.includes(id) ? "roll" : "stack"), "rollStack");
    }
  }
}

// ---------------------------------------------------------------- properties of polygons and solids

const POLY: [string, number][] = [["triangle", 3], ["quadrilateral", 4], ["pentagon", 5], ["hexagon", 6], ["heptagon", 7], ["octagon", 8], ["nonagon", 9], ["decagon", 10]];
const SOLID_FEV: Record<string, [number, number, number]> = { cube: [6, 12, 8], cuboid: [6, 12, 8], triPrism: [5, 9, 6], squarePyramid: [5, 8, 5], tetra: [4, 6, 4], pentPrism: [7, 15, 10], hexPyramid: [7, 12, 7] };
const CLUES: Record<string, string[]> = {
  square: ["eq4", "ra4", "par2", "diagPerp", "diagEq"],
  rectangle: ["ra4", "par2", "diagEq"],
  rhombus: ["eq4", "par2", "diagPerp"],
  parallelogram: ["par2"],
  trapezoid: ["par1"],
  kite: ["adjEq", "diagPerp"],
};

function props(rng: Rng, l: Level, kind: string): Ask {
  switch (kind) {
    case "polyName": {
      const pool = POLY.slice(0, l.lv <= 2 ? 4 : 8);
      const [name, n] = pick(rng, pool);
      return pickAsk(rng, `§ge.n.${name}`, pool.filter(([x]) => x !== name).slice(0, 3).map(([x]) => `§ge.n.${x}`), "polyByCount", { n });
    }
    case "polyCount": {
      const pool = POLY.slice(0, l.lv <= 2 ? 4 : 8);
      const [name, n] = pick(rng, pool);
      const vertices = rng() < 0.5;
      return pickAsk(rng, n, [n + 1, n - 1, n + 2].filter((x) => x > 0), vertices ? "polyVertices" : "polySides", { $s: `ge.n.${name}` });
    }
    case "clues": {
      for (let attempt = 0; attempt < 60; attempt++) {
        const target = pick(rng, Object.keys(CLUES));
        const clues = shuffle(rng, CLUES[target]!).slice(0, 2);
        const others = Object.keys(CLUES).filter((s) => s !== target && !clues.every((c) => CLUES[s]!.includes(c)));
        if (others.length < 3) continue;
        return pickAsk(rng, `§ge.n.${target}`, shuffle(rng, others).slice(0, 3).map((s) => `§ge.n.${s}`), "cluesShape", { list: clues.map((c) => `§ge.c.${c}`).join(" · ") });
      }
      return pickAsk(rng, "§ge.n.square", ["§ge.n.trapezoid", "§ge.n.kite", "§ge.n.parallelogram"], "cluesShape", { list: "§ge.c.eq4 · §ge.c.ra4" });
    }
    case "oddOne": {
      const quad = shuffle(rng, ["square", "rectangle", "rhombus", "kite", "parallelogram"]).slice(0, 3);
      const odd = pick(rng, ["triangle", "pentagon", "hexagon", "circle"]);
      return pickAsk(rng, `§ge.n.${odd}`, quad.map((q) => `§ge.n.${q}`), "oddOneOut", {});
    }
    case "solidCount": {
      const s = pick(rng, Object.keys(SOLID_FEV).slice(0, l.lv <= 3 ? 5 : 7));
      const [f, e, v] = SOLID_FEV[s]!;
      const which = pick(rng, [0, 1, 2]);
      const answer = [f, e, v][which]!;
      return numPick(rng, answer, [answer + 1, answer - 1, answer + 2, answer - 2], ["countFaces", "countEdges", "countVertices"][which]!, { $s: `ge.sol.${s}` });
    }
    case "nPrism": {
      const n = ri(rng, 3, 8);
      const pyramid = rng() < 0.5;
      const which = pick(rng, [0, 1, 2]);
      const fev = pyramid ? [n + 1, 2 * n, n + 1] : [n + 2, 3 * n, 2 * n];
      return key(rng, fev[which]!, ["nFaces", "nEdges", "nVertices"][which]!, { n, $kind: pyramid ? "ge.pyramid" : "ge.prism" }, `${n}`, { spread: 3 });
    }
    case "rows": {
      const r = ri(rng, 2, 6);
      const c = ri(rng, 2, 7);
      return key(rng, r * c, "rowsCols", { r, c }, `${r} × ${c}`, { spread: 3 });
    }
    default: {
      const quads = shuffle(rng, ["square", "rectangle", "rhombus", "parallelogram", "kite", "trapezoid"]).slice(0, byTier(l.tier, 4, 5, 6));
      const par2 = ["square", "rectangle", "rhombus", "parallelogram"];
      return sortRound(quads.map((n) => ({ id: n, label: `§ge.n.${n}` })), [{ id: "yes", label: "§ge.twoPairs", icon: "∥" }, { id: "no", label: "§ge.notTwoPairs", icon: "✖️" }], (id) => (par2.includes(id) ? "yes" : "no"), "sortQuads");
    }
  }
}

function sym(rng: Rng, l: Level, kind: string): Ask {
  if (kind === "lines") {
    const shapes: [string, number][] = [["rectangle", 2], ["square", 4], ["equilateral", 3], ["rpentagon", 5], ["rhexagon", 6], ["isosceles", 1], ["rhombus", 2]];
    const [name, n] = pick(rng, shapes.slice(0, l.lv <= 2 ? 3 : 7));
    return numPick(rng, n, [n + 1, n - 1, n + 2, 0], "symLines", { $s: `ge.n.${name}` });
  }
  const yes = ["A", "H", "M", "O", "T", "U", "W", "X", "Y", "V"];
  const no = ["F", "G", "J", "L", "P", "R", "S", "Z"];
  const chosen = [...shuffle(rng, yes).slice(0, 3), ...shuffle(rng, no).slice(0, byTier(l.tier, 2, 3, 3))];
  return sortRound(shuffle(rng, chosen.map((c) => ({ id: c, label: c }))), [{ id: "sym", label: "§ge.symmetric", icon: "🪞" }, { id: "not", label: "§ge.notSymmetric", icon: "🙅" }], (id) => (yes.includes(id) ? "sym" : "not"), "symSort");
}

// ---------------------------------------------------------------- angles

const ATYPE = (a: number): string => (a < 90 ? "acute" : a === 90 ? "right" : a < 180 ? "obtuse" : a === 180 ? "straight" : "reflex");
const RULES = ["line", "point", "tri", "vert", "corr", "alt", "co", "quad"];
const PAIRS: [string, string][] = [["vert", "X"], ["corr", "F"], ["alt", "Z"], ["co", "C"]];

function angle(rng: Rng, l: Level, kind: string): Ask {
  const a5 = (lo: number, hi: number): number => ri(rng, lo / 5, hi / 5) * 5;
  switch (kind) {
    case "type": {
      const a = pick(rng, [a5(10, 85), 90, a5(95, 175), 180, a5(185, 355)].slice(0, l.lv <= 3 ? 3 : 5));
      const answer = ATYPE(a);
      const pool = (l.lv <= 3 ? ["acute", "right", "obtuse"] : ["acute", "right", "obtuse", "straight", "reflex"]).filter((t) => t !== answer);
      return pickAsk(rng, `§ge.a.${answer}`, shuffle(rng, pool).slice(0, 3).map((t) => `§ge.a.${t}`), "angleType", { a });
    }
    case "compare": {
      const vals = new Set<number>();
      vals.add(90);
      while (vals.size < byTier(l.tier, 4, 5, 6)) vals.add(a5(20, 170));
      const items = [...vals].map((v) => ({ id: `${v}`, label: `${v}°` }));
      return sortRound(shuffle(rng, items), [{ id: "less", label: "§ge.smallerRight", icon: "↙️" }, { id: "eq", label: "§ge.isRight", icon: "📐" }, { id: "more", label: "§ge.biggerRight", icon: "↗️" }], (id) => (Number(id) < 90 ? "less" : Number(id) === 90 ? "eq" : "more"), "angleCompare");
    }
    case "read": {
      const x = ri(rng, 1, 8) * 20;
      const ticks = Array.from({ length: 10 }, (_, i) => ({ label: String(i * 20) }));
      return numPick(rng, x, [180 - x, x + 10, x - 10, x + 20].filter((v) => v !== x && v > 0), "protractorRead", {}, { kind: "line", ticks, marker: x / 20 }, "°");
    }
    case "line": {
      const a = a5(20, 160);
      return key(rng, 180 - a, "angleLine", { a }, `180 − ${a}`, { suffix: "°", spread: 10 });
    }
    case "point": {
      const n = byTier(l.tier, 2, 3, 3);
      const parts = Array.from({ length: n }, () => a5(40, 120));
      const sum = parts.reduce((x, y) => x + y, 0);
      if (sum >= 340) return angle(rng, l, kind);
      return key(rng, 360 - sum, "anglePoint", { list: parts.map((p) => `${p}°`).join(", ") }, `360 − ${parts.join(" − ")}`, { suffix: "°", spread: 10 });
    }
    case "tri": {
      const a = a5(30, 90);
      const b = a5(30, 100);
      return key(rng, 180 - a - b, "angleTri", { a, b }, `180 − ${a} − ${b}`, { suffix: "°", spread: 10 });
    }
    case "quad": {
      const a = a5(60, 120);
      const b = a5(60, 120);
      const c = a5(60, 110);
      return key(rng, 360 - a - b - c, "angleQuad", { a, b, c }, `360 − ${a} − ${b} − ${c}`, { suffix: "°", spread: 10 });
    }
    case "vert": {
      const a = a5(20, 160);
      return rng() < 0.5 ? key(rng, a, "angleVert", { a }, `${a}°`, { suffix: "°", spread: 10 }) : key(rng, 180 - a, "angleVertNext", { a }, `180 − ${a}`, { suffix: "°", spread: 10 });
    }
    case "pairs": {
      const [id] = pick(rng, PAIRS);
      return pickAsk(rng, `§ge.p.${id}`, PAIRS.filter(([x]) => x !== id).map(([x]) => `§ge.p.${x}`), "anglePair", { $d: `ge.pd.${id}` });
    }
    case "parallel": {
      const a = a5(30, 150);
      const kindOf = pick(rng, ["corr", "alt", "co"]);
      const answer = kindOf === "co" ? 180 - a : a;
      return key(rng, answer, "angleParallel", { a, $rel: `ge.p.${kindOf}` }, kindOf === "co" ? `180 − ${a}` : `${a}°`, { suffix: "°", spread: 10 });
    }
    case "chain": {
      const p = a5(100, 160);
      const r = a5(30, p - 40);
      return key(rng, p - r, "angleChain", { p, r }, `180 − (180 − ${p}) − ${r}`, { suffix: "°", spread: 10 });
    }
    case "reason": {
      const rule = pick(rng, ["line", "point", "tri", "vert", "co"]);
      const a = a5(30, 130);
      const statement = rule === "line" ? `x = 180 − ${a}` : rule === "point" ? `x = 360 − ${a} − ${a + 20}` : rule === "tri" ? `x = 180 − ${a} − 40` : rule === "vert" ? `x = ${a}` : `x = 180 − ${a}`;
      const answer = `§ge.r.${rule}`;
      return pickAsk(rng, answer, RULES.filter((r) => r !== rule && r !== "corr" && r !== "alt" && !(["line", "co"].includes(rule) && ["line", "co"].includes(r))).slice(0, 3).map((r) => `§ge.r.${r}`), "angleReason", { statement });
    }
    case "reasonCheck": {
      const rule = pick(rng, ["line", "point", "tri", "vert", "co"]);
      const ok = rng() < 0.5;
      const shown = ok ? rule : pick(rng, ["line", "point", "tri", "vert", "co"].filter((r) => r !== rule));
      const a = a5(30, 130);
      const statement = rule === "line" ? `x = 180 − ${a}` : rule === "point" ? `x = 360 − ${a} − ${a + 20}` : rule === "tri" ? `x = 180 − ${a} − 40` : rule === "vert" ? `x = ${a}` : `x = 180 − ${a}`;
      void statement;
      const eq = rule === "point" ? `x = 360 − ${a} − ${a + 20}` : rule === "tri" ? `x = 180 − ${a} − 40` : rule === "vert" ? `x = ${a}` : `x = 180 − ${a}`;
      const sameAnswer = shown === "co" && rule === "line" ? true : shown === "line" && rule === "co";
      return yesNo(rng, ok || sameAnswer, "reasonOk", { statement: eq, $reason: `ge.r.${shown}` });
    }
    default: {
      const a = pick(rng, [90, a5(20, 85), a5(95, 175)]);
      return yesNo(rng, a === 90, "isRightAngle", { a });
    }
  }
}

// ---------------------------------------------------------------- lines

function lines(rng: Rng, l: Level, kind: string): Ask {
  switch (kind) {
    case "relation": {
      const rel = pick(rng, l.lv <= 3 ? ["parallel", "perp"] : ["parallel", "perp", "cross"]);
      const answer = `§ge.l.${rel}`;
      return pickAsk(rng, answer, ["parallel", "perp", "cross"].filter((r) => r !== rel).map((r) => `§ge.l.${r}`), "lineRelation", { $d: `ge.ld.${rel}` });
    }
    case "family": {
      const glyphs: [string, string][] = [["•", "point"], ["A ──── B", "segment"], ["A ────→", "ray"], ["←────→", "line"]];
      const [g, id] = pick(rng, glyphs);
      return pickAsk(rng, `§ge.l.${id}`, glyphs.filter(([, x]) => x !== id).map(([, x]) => `§ge.l.${x}`), "lineFamily", {}, text(g));
    }
    case "direction": {
      const v = rng() < 0.5;
      return pickAsk(rng, v ? "§ge.l.vertical" : "§ge.l.horizontal", [v ? "§ge.l.horizontal" : "§ge.l.vertical"], "lineDirection", { $d: v ? "ge.ld.plumb" : "ge.ld.horizon" });
    }
    case "segment": {
      const a = ri(rng, 0, 6);
      const b = a + ri(rng, 3, 9);
      return key(rng, b - a, "segmentLen", { a, b }, `${b} − ${a}`, { suffix: "cm", spread: 3 });
    }
    case "collinear": {
      const on = rng() < 0.5;
      const k = ri(rng, 1, 3);
      const pts: [number, number][] = [[1, 1], [2, 1 + k], [3, 1 + 2 * k]];
      if (!on) pts[2] = [3, 1 + 2 * k + pick(rng, [1, -1])];
      return yesNo(rng, on, "collinearQ", { pts: pts.map(([x, y]) => `(${x}, ${y})`).join("  ") });
    }
    default: {
      const straight = ["—", "|", "╱", "─"];
      const curved = ["~", "⌒", "∿", "◠"];
      const chosen = [...shuffle(rng, straight).slice(0, 2), ...shuffle(rng, curved).slice(0, byTier(l.tier, 2, 2, 3))];
      return sortRound(shuffle(rng, chosen.map((g) => ({ id: g, label: g }))), [{ id: "straight", label: "§ge.straightLine", icon: "📏" }, { id: "curved", label: "§ge.curvedLine", icon: "🌊" }], (id) => (straight.includes(id) ? "straight" : "curved"), "straightSort");
    }
  }
}

// ---------------------------------------------------------------- triangles

function tri(rng: Rng, l: Level, kind: string): Ask {
  const kinds = ["equilateral", "isosceles", "scalene"];
  const sidesOf = (type: string): [number, number, number] => {
    const a = ri(rng, 3, 9);
    if (type === "equilateral") return [a, a, a];
    if (type === "isosceles") return [a, a, Math.max(2, a + pick(rng, [-2, -1, 1, 2]))];
    for (;;) {
      const b = ri(rng, 3, 9);
      const c = ri(rng, 3, 9);
      if (a !== b && b !== c && a !== c && a + b > c && a + c > b && b + c > a) return [a, b, c];
    }
  };
  const angleType = (a: number, b: number): string => {
    const c = 180 - a - b;
    const m = Math.max(a, b, c);
    return m === 90 ? "right" : m > 90 ? "obtuse" : "acute";
  };
  switch (kind) {
    case "sides": {
      const t = pick(rng, kinds);
      const s = sidesOf(t);
      const actual = s[0] === s[1] && s[1] === s[2] ? "equilateral" : s[0] === s[1] || s[1] === s[2] || s[0] === s[2] ? "isosceles" : "scalene";
      return pickAsk(rng, `§ge.t.${actual}`, kinds.filter((x) => x !== actual).map((x) => `§ge.t.${x}`), "triBySides", { sides: s.join(", ") });
    }
    case "angles": {
      const t = pick(rng, ["acute", "right", "obtuse"]);
      const a = t === "right" ? 90 : t === "obtuse" ? ri(rng, 100, 120) : ri(rng, 50, 75);
      const b = t === "right" ? ri(rng, 30, 60) : t === "obtuse" ? ri(rng, 20, 40) : ri(rng, 50, 65);
      const actual = angleType(a, b);
      return pickAsk(rng, `§ge.t.${actual}`, ["acute", "right", "obtuse"].filter((x) => x !== actual).map((x) => `§ge.t.${x}`), "triByAngles", { angles: `${a}°, ${b}°, ${180 - a - b}°` });
    }
    case "sortSides": {
      const picked = shuffle(rng, kinds).concat(pick(rng, kinds)).slice(0, byTier(l.tier, 3, 4, 4));
      const items = picked.map((t, i) => ({ id: `t${i}`, label: sidesOf(t).join(", ") }));
      const typeOf = (label: string): string => { const [a, b, c] = label.split(", ").map(Number) as [number, number, number]; return a === b && b === c ? "equilateral" : a === b || b === c || a === c ? "isosceles" : "scalene"; };
      return sortRound(uniqueLabels(items), kinds.map((t) => ({ id: t, label: `§ge.t.${t}` })), (id) => typeOf(items.find((i) => i.id === id)!.label), "triSortSides");
    }
    case "sortAngles": {
      const items: { id: string; label: string }[] = [];
      const types: string[] = [];
      const want = shuffle(rng, ["acute", "right", "obtuse"]).concat(pick(rng, ["acute", "right", "obtuse"]));
      want.slice(0, byTier(l.tier, 3, 4, 4)).forEach((t, i) => {
        const a = t === "right" ? 90 : t === "obtuse" ? ri(rng, 100, 120) : ri(rng, 50, 75);
        const b = t === "right" ? ri(rng, 30, 60) : t === "obtuse" ? ri(rng, 20, 40) : ri(rng, 50, 65);
        items.push({ id: `a${i}`, label: `${a}°, ${b}°, ${180 - a - b}°` });
        types.push(angleType(a, b));
      });
      return sortRound(uniqueLabels(items), ["acute", "right", "obtuse"].map((t) => ({ id: t, label: `§ge.t.${t}` })), (id) => types[Number(id.slice(1))]!, "triSortAngles");
    }
    case "ineq": {
      const a = ri(rng, 3, 9);
      const b = ri(rng, 3, 9);
      const closes = rng() < 0.5;
      const c = closes ? ri(rng, Math.abs(a - b) + 1, a + b - 1) : a + b + ri(rng, 0, 4);
      return yesNo(rng, closes, "willClose", { sides: `${a}, ${b}, ${c}` });
    }
    case "limit": {
      const a = ri(rng, 3, 9);
      const b = ri(rng, 3, 9);
      return key(rng, a + b - 1, "longestLimit", { a, b }, `${a} + ${b} − 1`, { suffix: "cm", spread: 2 });
    }
    case "congruent": {
      const [a, b, c] = sidesOf("scalene");
      const same = rng() < 0.5;
      const other: [number, number, number] = same ? [c, a, b] : [a, b, c + pick(rng, [1, -1])];
      return yesNo(rng, same, "sameTriangle", { s1: `${a}, ${b}, ${c}`, s2: other.join(", ") });
    }
    default: {
      return pickAsk(rng, "§ge.rigidTri", ["§ge.rigidSquare", "§ge.rigidBoth", "§ge.rigidNone"], "rigidFrame", {});
    }
  }
}

function uniqueLabels(items: { id: string; label: string }[]): { id: string; label: string }[] {
  const seen = new Set<string>();
  return items.map((i, k) => {
    let label = i.label;
    while (seen.has(label)) label += " ";
    seen.add(label);
    void k;
    return { id: i.id, label };
  });
}

function circ(rng: Rng, l: Level, kind: string): Ask {
  switch (kind) {
    case "parts": {
      const parts = ["radius", "diameter", "circumference", "chord", "centre"];
      const part = pick(rng, parts.slice(0, l.lv <= 4 ? 4 : 5));
      return pickAsk(rng, `§ge.cp.${part}`, parts.filter((x) => x !== part).slice(0, 3).map((x) => `§ge.cp.${x}`), "circleParts", { $d: `ge.cpd.${part}` });
    }
    case "flip": {
      const r = ri(rng, 2, 25);
      return rng() < 0.5 ? key(rng, 2 * r, "radiusToDiameter", { r }, `2 × ${r}`, { suffix: "cm", spread: 3 }) : key(rng, r, "diameterToRadius", { d: 2 * r }, `${2 * r} ÷ 2`, { suffix: "cm", spread: 3 });
    }
    case "compass": {
      const d = ri(rng, 3, 15) * 2;
      return key(rng, d / 2, "compassSet", { d }, `${d} ÷ 2`, { suffix: "cm", spread: 2 });
    }
    default: {
      const side = ri(rng, 3, 15) * 2;
      return rng() < 0.5 ? key(rng, side, "circleBoxD", { side }, `${side}`, { suffix: "cm", spread: 3 }) : key(rng, side / 2, "circleBoxR", { side }, `${side} ÷ 2`, { suffix: "cm", spread: 3 });
    }
  }
}

function solid(rng: Rng, l: Level, kind: string): Ask {
  const bar = (n: number): string => "■".repeat(n);
  switch (kind) {
    case "net": {
      const top = ri(rng, 0, 3);
      const bottom = ri(rng, 0, 3);
      const rowStr = (pos: number): string => Array.from({ length: 4 }, (_, i) => (i === pos ? "■" : "·")).join("");
      const valid = rng() < 0.55;
      if (valid) return yesNo(rng, true, "netFolds", {}, text(`${rowStr(top)}\n${bar(4)}\n${rowStr(bottom)}`));
      const bad = pick(rng, [`${bar(6)}`, `${bar(3)}\n${bar(3)}`, `${bar(5)}\n··■··`, `■■··\n■■■■`]);
      return yesNo(rng, false, "netFolds", {}, text(bad));
    }
    case "views": {
      const grid = Array.from({ length: 2 }, () => Array.from({ length: 3 }, () => ri(rng, 1, 3)));
      const front = [0, 1, 2].map((c) => Math.max(grid[0]![c]!, grid[1]![c]!));
      const answer = front.join(", ");
      const wrong = distinct(answer, [grid[0]!.join(", "), grid[1]!.join(", "), [0, 1, 2].map((c) => grid[0]![c]! + grid[1]![c]!).join(", "), [...front].reverse().join(", ")], 3, (k) => `${front[0]! + k}, ${front[1]}, ${front[2]}`);
      return pickAsk(rng, answer, wrong, "frontView", {}, text(`${grid[0]!.join(" ")}\n${grid[1]!.join(" ")}`));
    }
    default: {
      const grid = Array.from({ length: 2 }, () => Array.from({ length: 3 }, () => ri(rng, 1, 3)));
      return key(rng, grid.flat().reduce((a, b) => a + b, 0), "totalCubes", {}, `${grid[0]!.join(" ")} / ${grid[1]!.join(" ")}`, { spread: 3 });
    }
  }
}

const HIER: [string, boolean][] = [["sq_rect", true], ["rect_sq", false], ["sq_rhombus", true], ["rhombus_sq", false], ["sq_par", true], ["rect_par", true], ["par_rect", false], ["rhombus_par", true], ["tri_quad", false], ["kite_rhombus", false]];
const DIAG: [string, string[]][] = [["square", ["equal", "perp", "bisect"]], ["rectangle", ["equal", "bisect"]], ["rhombus", ["perp", "bisect"]], ["parallelogram", ["bisect"]], ["kite", ["perp"]]];

function quad(rng: Rng, l: Level, kind: string): Ask {
  switch (kind) {
    case "hierarchy": {
      const [id, truth] = pick(rng, HIER);
      return yesNo(rng, truth, "hierarchyQ", { $s: `ge.h.${id}` });
    }
    case "regular": {
      const isRegular = rng() < 0.5;
      const poly = pick(rng, ["square", "triangle", "pentagon", "hexagon"]);
      const sidesLine = isRegular ? "§ge.allEqualSides" : "§ge.sidesDiffer";
      const anglesLine = isRegular ? "§ge.allEqualAngles" : "§ge.anglesDiffer";
      return yesNo(rng, isRegular, "regularQ", { $p: `ge.n.${poly}`, info: `${sidesLine} · ${anglesLine}` });
    }
    case "lean": {
      return pickAsk(rng, "§ge.n.parallelogram", ["§ge.n.rectangle", "§ge.n.kite", "§ge.n.circle"], "leanRect", {}, text("▱"));
    }
    case "parts": {
      const n = pick(rng, [2, 3, 4, 5, 6, 8]);
      return pickAsk(rng, `1/${n}`, [2, 3, 4, 5, 6, 8].filter((x) => x !== n).slice(0, 3).map((x) => `1/${x}`), "equalPieces", { n });
    }
    case "equalParts": {
      const n = pick(rng, [2, 3, 4, 6]);
      const k = ri(rng, 1, n - 1);
      const answer = `${k}/${n}`;
      return pickAsk(rng, answer, distinct(answer, [`${n - k}/${n}`, `${k}/${n + 1}`, `1/${n}`, `${k + 1}/${n}`], 3, (j) => `${k + j}/${n + 2}`), "namePiece", { k, n }, text("▦"));
    }
    case "equalArea": {
      const a = pick(rng, [2, 3, 4, 6]);
      const b = pick(rng, [6, 8, 12]);
      const area = a * b;
      const c = pick(rng, [2, 3, 4, 6].filter((x) => area % x === 0 && x !== a));
      return key(rng, area / c, "sameArea", { a, b, c }, `${a} × ${b} = ${c} × ?`, { spread: 3 });
    }
    default: {
      const [shapeName, props] = pick(rng, DIAG);
      const list = props.map((p) => `§ge.dg.${p}`).join(" · ");
      const others = DIAG.filter(([n, p]) => n !== shapeName && !props.every((x) => p.includes(x)));
      const wrong = shuffle(rng, others.map(([n]) => n)).slice(0, 3);
      if (wrong.length < 3) return quad(rng, l, kind);
      return pickAsk(rng, `§ge.n.${shapeName}`, wrong.map((n) => `§ge.n.${n}`), "diagonalsClue", { list });
    }
  }
}

export function rollGeomeria(spec: GeoSpec, rng: Rng, l: Level): Ask {
  switch (spec.family) {
    case "gobbler": return gobblerMeal(rng, l);
    case "shapebingo": return shapeBingo(rng, l);
    case "sorterbox": return sorterBox(rng, l);
    case "marchgate": return marchGate(rng, l);
    case "shapeposter": return shapePoster(rng, l);
    case "shaperopes": return shapeRopes(rng, l);
    case "shapestones": return shapeStones(rng, l);
    case "oddshadow": return oddShadow(rng, l);
    case "walksides": return walkSides(rng, l);
    case "pensticks": return penSticks(rng, l);
    case "balloons": return cornerBalloons(rng, l);
    case "ladybird": return ladybirdStop(rng, l);
    case "nametags": return nameTags(rng, l);
    case "solidflip": return solidFlip(rng, l);
    case "solidpond": return solidPond(rng, l);
    case "flatpost": return flatPost(rng, l);
    case "slideramp": return slideRamp(rng, l);
    case "tilttray": return tiltTray(rng, l);
    case "towerup": return towerUp(rng, l);
    case "jigfill": return jigFill(rng, l);
    case "seaglass": return seaGlass(rng, l);
    case "slidejoin": return slideJoin(rng, l);
    case "streethunt": return streetHunt(rng, l);
    case "traceshape": return traceShape(rng, l);
    case "hoops": return hoopsRound(rng, l);
    case "spellshape": return spellShape(rng, l);
    case "shapecart": return shapeCart(rng, l);
    case "turnfit": return turnFit(rng, l);
    case "tidehoops": return tideHoops(rng, l);
    case "trirepair": return triRepair(rng, l);
    case "splitter": return houseSplitter(rng, l);
    case "solidbag": return solidBag(rng, l);
    case "solidrain": return solidRain(rng, l);
    case "labelfix": return labelFix(rng, l);
    case "pencopy": return penCopy(rng, l);
    case "roadsort": return roadSort(rng, l);
    case "pathbuild": return pathBuild(rng, l);
    case "rulerbridge": return rulerBridge(rng, l);
    case "stringtight": return stringTight(rng, l);
    case "flat": return flat(rng, l, spec.kind);
    case "props": return props(rng, l, spec.kind);
    case "sym": return sym(rng, l, spec.kind);
    case "angle": return angle(rng, l, spec.kind);
    case "lines": return lines(rng, l, spec.kind);
    case "tri": return tri(rng, l, spec.kind);
    case "circ": return circ(rng, l, spec.kind);
    case "solid": return solid(rng, l, spec.kind);
    case "quad": return quad(rng, l, spec.kind);
  }
}

void opts;
void byTier;
void uniq;

/** One game of this world. An activity imports it from here, so it only brings this world's rules with it. */
export const defineWorldGame = worldGameDefiner(rollGeomeria);
