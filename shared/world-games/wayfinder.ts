import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, keypadAsk, opts, pick, pickAsk, ri, sortRound, type Ask, type Level } from "./common.js";
import { toyRoom } from "./toyroom.js";
import { wordBaskets } from "./wordbaskets.js";
import { ballDrop } from "./balldrop.js";
import { stageSwap } from "./stageswap.js";
import { copyShelf } from "./copyshelf.js";
import { towerCopy } from "./towercopy.js";
import { sealSwim } from "./sealswim.js";
import { danceMaker } from "./dancemaker.js";
import { teddyStones } from "./teddystones.js";
import { roboRun } from "./roborun.js";
import { noteDrive } from "./notedrive.js";
import { mapGap } from "./mapgap.js";
import { worldGameDefiner } from "./defineGame.js";

// Wayfinder Reach (position and movement): maps, compasses and robot routes. Pictures are small text grids and
// emoji. One generator per family; the activity picks the family and its settings.

export type PosSpec =
  | { world: "pos"; family: "place"; kind: "where" | "move" }
  | { world: "pos"; family: "toyroom" }
  | { world: "pos"; family: "wordbaskets" }
  | { world: "pos"; family: "balldrop" }
  | { world: "pos"; family: "stageswap" }
  | { world: "pos"; family: "copyshelf" }
  | { world: "pos"; family: "towercopy" }
  | { world: "pos"; family: "sealswim" }
  | { world: "pos"; family: "dancemaker" }
  | { world: "pos"; family: "teddystones" }
  | { world: "pos"; family: "roborun" }
  | { world: "pos"; family: "notedrive" }
  | { world: "pos"; family: "mapgap" }
  | { world: "pos"; family: "copy"; kind: "layout" }
  | { world: "pos"; family: "turn"; kind: "lr" | "steps" | "face" | "name" | "clock" | "cwSort" | "compass" | "eight" }
  | { world: "pos"; family: "route"; kind: "follow" | "write" | "shortest" | "gridRef" | "planFind" }
  | { world: "pos"; family: "coord"; kind: "read" | "across" | "complete" | "quadrant" | "blocks" | "polygon" }
  | { world: "pos"; family: "transform"; kind: "translate" | "describe" | "reflect" | "reflectAxis" | "mirrorLine" | "rotate" }
  | { world: "pos"; family: "scale"; kind: "map" | "ratio" | "room" | "enlarge" | "shrink" | "similar" | "factor" | "area" };

const text = (t: string) => ({ kind: "text", text: t });
const row = (items: string[]) => ({ kind: "row", items });
const key = (rng: Rng, answer: number, prompt: string, vars: Ask["vars"], expr: string, config: Parameters<typeof keypadAsk>[5] = {}): Ask => keypadAsk(rng, answer, prompt, vars, expr, { maxLen: 6, ...config });

function distinct(correct: string, candidates: string[], count: number, fill: (k: number) => string): string[] {
  const out: string[] = [];
  for (const c of candidates) if (c !== correct && !out.includes(c) && out.length < count) out.push(c);
  for (let k = 1; out.length < count && k < 400; k++) {
    const f = fill(k);
    if (f !== correct && !out.includes(f)) out.push(f);
  }
  return out;
}
const yesNo = (rng: Rng, yes: boolean, prompt: string, vars: Ask["vars"], picture?: unknown): Ask => pickAsk(rng, yes ? "§wf.yes" : "§wf.no", [yes ? "§wf.no" : "§wf.yes"], prompt, vars, picture);
const pt = (x: number, y: number): string => `(${x}, ${y})`;

// ---------------------------------------------------------------- where is it

const TOYS = ["🧸", "⚽", "🐱", "🚗", "🎈"];
const HOMES = ["📦", "🪑", "🌳", "🏠"];

function place(rng: Rng, l: Level, kind: string): Ask {
  const toy = pick(rng, TOYS);
  const home = pick(rng, HOMES);
  if (kind === "where") {
    const poss = ["onTop", "under", "nextTo", ...(l.tier >= 2 || l.lv >= 1 ? ["between"] : [])];
    const p = pick(rng, poss);
    const scene = p === "onTop" ? `${toy}\n${home}` : p === "under" ? `${home}\n${toy}` : p === "nextTo" ? `${toy} ${home}` : `${home} ${toy} ${home}`;
    return pickAsk(rng, `§wf.p.${p}`, ["onTop", "under", "nextTo", "between"].filter((x) => x !== p).slice(0, 3).map((x) => `§wf.p.${x}`), "whereIs", { toy, home }, text(scene));
  }
  // move: movement words
  const moves: [string, string][] = [["🦘", "hop"], ["🌀", "spin"], ["🚶", "march"], ["🛷", "slide"], ["👏", "clap"]];
  const [emoji, word] = pick(rng, moves);
  return pickAsk(rng, `§wf.m.${word}`, moves.filter(([, w]) => w !== word).slice(0, 3).map(([, w]) => `§wf.m.${w}`), "moveWord", {}, text(emoji));
}

// Every picture has its own base shape, so no layout is told apart by hue alone (colour-blind children).
export const COPY_SYMBOLS = ["🔴", "🔷", "🌸", "🔺", "⬛", "⭐"];

function copy(rng: Rng, l: Level): Ask {
  const set = shuffle(rng, COPY_SYMBOLS).slice(0, 3);
  const n = byTier(l.tier, 3, 4, 5);
  const shown = Array.from({ length: n }, () => pick(rng, set));
  const label = (arr: string[]): string => arr.join("");
  const answer = label(shown);
  const swapped = (i: number): string[] => {
    const a = [...shown];
    const j = (i + 1) % n;
    [a[i], a[j]] = [a[j]!, a[i]!];
    return a;
  };
  const changed = (i: number): string[] => shown.map((s, k) => (k === i ? set.find((x) => x !== s)! : s));
  const wrong = distinct(answer, [label(swapped(0)), label(changed(n - 1)), label([...shown].reverse()), label(changed(0)), label(swapped(1))], 3, (k) => label(changed(k % n)) + set[k % 3]!);
  return pickAsk(rng, answer, wrong, "copyLayout", {}, row(shown));
}

// ---------------------------------------------------------------- turns and directions

const DIRS4 = ["N", "E", "S", "W"];
const DIRS8 = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
const ARROW: Record<string, string> = { N: "⬆️", NE: "↗️", E: "➡️", SE: "↘️", S: "⬇️", SW: "↙️", W: "⬅️", NW: "↖️" };
const TURNS: [string, number][] = [["quarter", 1], ["half", 2], ["threeQuarter", 3], ["whole", 4]];

function turn(rng: Rng, l: Level, kind: string): Ask {
  switch (kind) {
    case "lr": {
      const left = rng() < 0.5;
      return pickAsk(rng, left ? "§wf.left" : "§wf.right", [left ? "§wf.right" : "§wf.left"], "leftRight", {}, text(left ? "⬅️" : "➡️"));
    }
    case "steps": {
      const start = ri(rng, 3, 8);
      const fwd = ri(rng, 1, 4);
      const back = ri(rng, 1, Math.min(3, start + fwd - 1));
      return key(rng, start + fwd - back, "stepsAlong", { start, fwd, back }, `${start} + ${fwd} − ${back}`, { spread: 2 });
    }
    case "face": {
      const from = pick(rng, DIRS4);
      const [name, q] = pick(rng, TURNS.slice(0, l.lv <= 1 ? 2 : 3));
      const cw = l.lv <= 1 ? true : rng() < 0.6;
      const idx = (DIRS4.indexOf(from) + (cw ? q : -q) + 8) % 4;
      const answer = DIRS4[idx]!;
      return pickAsk(rng, `§wf.d.${answer}`, DIRS4.filter((d) => d !== answer).map((d) => `§wf.d.${d}`), "faceAfter", { $from: `wf.d.${from}`, $turn: `wf.t.${name}`, $way: l.lv <= 1 ? "wf.cw" : cw ? "wf.cw" : "wf.acw" });
    }
    case "name": {
      const from = pick(rng, DIRS4);
      const [name, q] = pick(rng, TURNS.slice(0, 3));
      const to = DIRS4[(DIRS4.indexOf(from) + q) % 4]!;
      return pickAsk(rng, `§wf.t.${name}`, TURNS.filter(([n]) => n !== name).slice(0, 3).map(([n]) => `§wf.t.${n}`), "turnName", { $from: `wf.d.${from}`, $to: `wf.d.${to}` });
    }
    case "clock": {
      const from = pick(rng, [12, 3, 6, 9]);
      const [name, q] = pick(rng, TURNS.slice(0, 3));
      const to = ((from / 3 + q) % 4) * 3 || 12;
      return pickAsk(rng, `§wf.t.${name}`, TURNS.filter(([n]) => n !== name).slice(0, 3).map(([n]) => `§wf.t.${n}`), "clockTurn", { from, to });
    }
    case "cwSort": {
      const cw: [number, number][] = [[12, 3], [3, 6], [6, 9], [9, 12]];
      const acw: [number, number][] = [[3, 12], [6, 3], [9, 6], [12, 9]];
      const chosen = [...shuffle(rng, cw).slice(0, 2), ...shuffle(rng, acw).slice(0, byTier(l.tier, 2, 2, 3))];
      const id = ([a, b]: [number, number]): string => `${a}>${b}`;
      return sortRound(shuffle(rng, chosen.map((p) => ({ id: id(p), label: `${p[0]} → ${p[1]}` }))), [{ id: "cw", label: "§wf.cw", icon: "🔃" }, { id: "acw", label: "§wf.acw", icon: "🔄" }], (i) => (cw.some((p) => id(p) === i) ? "cw" : "acw"), "clockwiseSort");
    }
    case "compass": {
      const d = pick(rng, DIRS4);
      return pickAsk(rng, `§wf.d.${d}`, DIRS4.filter((x) => x !== d).map((x) => `§wf.d.${x}`), "compassPoint", {}, text(ARROW[d]!));
    }
    default: {
      const d = pick(rng, DIRS8);
      return pickAsk(rng, `§wf.d.${d}`, DIRS8.filter((x) => x !== d).slice(0, 3).map((x) => `§wf.d.${x}`), "compassPoint", {}, text(ARROW[d]!));
    }
  }
}

// ---------------------------------------------------------------- routes on a grid

const COLS = "ABCDEF";
const cell = (c: number, r: number): string => `${COLS[c]}${r + 1}`;
const ARROWS: Record<string, string> = { U: "↑", D: "↓", L: "←", R: "→" };

function gridText(cols: number, rows: number, at: (c: number, r: number) => string): string {
  const head = `  ${COLS.slice(0, cols).split("").join("  ")}`;
  const lines = Array.from({ length: rows }, (_, r) => `${r + 1} ${Array.from({ length: cols }, (_, c) => at(c, r)).join(" ")}`);
  return [head, ...lines].join("\n");
}

function route(rng: Rng, l: Level, kind: string): Ask {
  const cols = byTier(l.tier, 3, 4, 5);
  const rows = cols;
  switch (kind) {
    case "gridRef": {
      const c = ri(rng, 0, cols - 1);
      const r = ri(rng, 0, rows - 1);
      const answer = cell(c, r);
      const wrong = distinct(answer, [cell(r % cols, c % rows), cell((c + 1) % cols, r), cell(c, (r + 1) % rows), cell(r, c)], 3, (k) => cell((c + k) % cols, (r + k) % rows));
      return pickAsk(rng, answer, wrong, "gridRef", {}, text(gridText(cols, rows, (x, y) => (x === c && y === r ? "⭐" : "·"))));
    }
    case "planFind": {
      const items = shuffle(rng, ["🛏️", "📚", "🪑", "🚪", "🪴", "📺", "🧸", "🖼️", "🕐"]).slice(0, cols * 1);
      const grid = Array.from({ length: rows }, () => Array.from({ length: cols }, () => "·"));
      const spots = shuffle(rng, Array.from({ length: cols * rows }, (_, i) => i)).slice(0, items.length);
      spots.forEach((s, i) => { grid[Math.floor(s / cols)]![s % cols] = items[i]!; });
      const k = ri(rng, 0, items.length - 1);
      const s = spots[k]!;
      return pickAsk(rng, items[k]!, items.filter((_, i) => i !== k).slice(0, 3), "planFind", { ref: cell(s % cols, Math.floor(s / cols)) }, text(gridText(cols, rows, (x, y) => grid[y]![x]!)));
    }
    case "shortest": {
      const dx = ri(rng, 1, byTier(l.tier, 3, 4, 5));
      const dy = ri(rng, 1, byTier(l.tier, 3, 4, 5));
      return key(rng, dx + dy, "shortestRoute", { from: cell(0, 0), to: cell(dx, dy) }, `${dx} + ${dy}`, { spread: 2 });
    }
    default: {
      const sx = ri(rng, 0, cols - 1);
      const sy = ri(rng, 0, rows - 1);
      const n = byTier(l.tier, 3, 4, 5);
      let x = sx;
      let y = sy;
      const cmds: string[] = [];
      while (cmds.length < n) {
        const c = pick(rng, ["U", "D", "L", "R"]);
        const nx = x + (c === "R" ? 1 : c === "L" ? -1 : 0);
        const ny = y + (c === "D" ? 1 : c === "U" ? -1 : 0);
        if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
        x = nx;
        y = ny;
        cmds.push(c);
      }
      if (kind === "follow") {
        const answer = cell(x, y);
        const wrong = distinct(answer, [cell(sx, sy), cell(Math.min(cols - 1, x + 1), y), cell(x, Math.min(rows - 1, y + 1)), cell(y % cols, x % rows)], 3, (k) => cell((x + k) % cols, (y + k) % rows));
        return pickAsk(rng, answer, wrong, "followRoute", { from: cell(sx, sy), route: cmds.map((c) => ARROWS[c]).join(" ") }, text(gridText(cols, rows, (cx, cy) => (cx === sx && cy === sy ? "🤖" : "·"))));
      }
      // write: pick the commands that reach the target
      const answer = cmds.map((c) => ARROWS[c]).join(" ");
      const flip = (c: string): string => ({ U: "D", D: "U", L: "R", R: "L" })[c]!;
      const endOf = (cs: string[]): string => {
        let ex = sx;
        let ey = sy;
        for (const c of cs) {
          ex += c === "R" ? 1 : c === "L" ? -1 : 0;
          ey += c === "D" ? 1 : c === "U" ? -1 : 0;
        }
        return `${ex},${ey}`;
      };
      const target = endOf(cmds);
      const variants = [
        cmds.map((c, i) => (i === n - 1 ? flip(c) : c)),
        cmds.map((c, i) => (i === 0 ? flip(c) : c)),
        cmds.map(flip),
        cmds.map((c, i) => (i === 1 ? flip(c) : c)),
        [...cmds.slice(0, n - 1)],
        [...cmds, pick(rng, ["U", "D", "L", "R"])],
      ];
      const wrong = [...new Set(variants.filter((v) => v.length > 0 && endOf(v) !== target).map((v) => v.map((c) => ARROWS[c]).join(" ")))].filter((v) => v !== answer);
      for (let k = 0; wrong.length < 3 && k < 40; k++) {
        const extra = [...cmds, "UDLR"[k % 4]!];
        const label = extra.map((c) => ARROWS[c]).join(" ");
        if (endOf(extra) !== target && !wrong.includes(label)) wrong.push(label);
      }
      return pickAsk(rng, answer, wrong.slice(0, 3), "writeRoute", { from: cell(sx, sy), to: cell(x, y) });
    }
  }
}

// ---------------------------------------------------------------- coordinates

const QUADS: [string, number, number][] = [["I", 1, 1], ["II", -1, 1], ["III", -1, -1], ["IV", 1, -1]];

function coord(rng: Rng, l: Level, kind: string): Ask {
  const max = byTier(l.tier, 5, 7, 9);
  switch (kind) {
    case "read": {
      const x = ri(rng, 1, max);
      const y = ri(rng, 1, max);
      const answer = pt(x, y);
      const wrong = distinct(answer, [pt(y, x), pt(x + 1, y), pt(x, y + 1), pt(x - 1, y)], 3, (k) => pt(x + k, y + k));
      const lines = Array.from({ length: max + 1 }, (_, r) => {
        const yy = max - r;
        return `${String(yy).padStart(2, " ")} ${Array.from({ length: max + 1 }, (_, xx) => (xx === x && yy === y ? "⭐" : "·")).join(" ")}`;
      });
      return pickAsk(rng, answer, wrong, "readPoint", {}, text([...lines, `   ${Array.from({ length: max + 1 }, (_, i) => i).join(" ")}`].join("\n")));
    }
    case "across": {
      const x = ri(rng, 1, max);
      const y = ri(rng, 1, max);
      const askX = rng() < 0.5;
      return key(rng, askX ? x : y, askX ? "acrossHow" : "upHow", { x, y }, pt(x, y), { spread: 2 });
    }
    case "complete": {
      const x1 = ri(rng, 1, max - 2);
      const y1 = ri(rng, 1, max - 2);
      const x2 = x1 + ri(rng, 2, 4);
      const y2 = y1 + ri(rng, 2, 4);
      const answer = pt(x1, y2);
      const wrong = distinct(answer, [pt(x2, y1), pt(x1, y1), pt(y2, x1), pt(x2, y2 + 1)], 3, (k) => pt(x1 + k, y2));
      return pickAsk(rng, answer, wrong, "fourthCorner", { a: pt(x1, y1), b: pt(x2, y1), c: pt(x2, y2) });
    }
    case "quadrant": {
      const [name, sx, sy] = pick(rng, QUADS);
      const x = sx * ri(rng, 1, 6);
      const y = sy * ri(rng, 1, 6);
      return pickAsk(rng, `§wf.q.${name}`, QUADS.filter(([n]) => n !== name).map(([n]) => `§wf.q.${n}`), "whichQuadrant", { p: pt(x, y) });
    }
    case "blocks": {
      const x = ri(rng, 1, 6);
      const y1 = ri(rng, 1, 5);
      const y2 = y1 + ri(rng, 2, 6);
      return key(rng, y2 - y1, "blocksNorth", { a: pt(x, y1), b: pt(x, y2) }, `${y2} − ${y1}`, { spread: 2 });
    }
    default: {
      const n = pick(rng, [3, 4]);
      const pts = shuffle(rng, [pt(1, 1), pt(4, 1), pt(4, 3), pt(1, 3), pt(2, 5), pt(3, 5)]).slice(0, n);
      const shapeName = n === 3 ? "triangle" : "quadrilateral";
      return pickAsk(rng, `§wf.s.${shapeName}`, ["triangle", "quadrilateral", "pentagon", "hexagon"].filter((s) => s !== shapeName).slice(0, 3).map((s) => `§wf.s.${s}`), "polygonPoints", { pts: pts.join(" → ") });
    }
  }
}

function transform(rng: Rng, l: Level, kind: string): Ask {
  const x = ri(rng, 1, 6);
  const y = ri(rng, 1, 6);
  switch (kind) {
    case "translate": {
      const dx = ri(rng, 1, 4) * (l.lv >= 5 && rng() < 0.4 ? -1 : 1);
      const dy = ri(rng, 1, 4);
      const answer = pt(x + dx, y + dy);
      const wrong = distinct(answer, [pt(x + dy, y + dx), pt(x - dx, y + dy), pt(x + dx, y - dy), pt(x + dx + 1, y + dy)], 3, (k) => pt(x + dx + k, y + dy));
      return pickAsk(rng, answer, wrong, "translatePoint", { p: pt(x, y), dx: Math.abs(dx), $h: dx > 0 ? "wf.right" : "wf.left", dy });
    }
    case "describe": {
      const dx = ri(rng, 1, 5);
      const dy = ri(rng, 1, 5);
      const label = (a: number, b: number): string => `§wf.right ${a}, §wf.up ${b}`;
      const answer = label(dx, dy);
      const wrong = distinct(answer, [label(dy, dx), label(dx + 1, dy), label(dx, dy + 1), label(dx, dy - 1 || 6)], 3, (k) => label(dx + k, dy + k));
      return pickAsk(rng, answer, wrong, "describeMove", { a: pt(x, y), b: pt(x + dx, y + dy) });
    }
    case "reflect": {
      const m = x + ri(rng, 1, 3);
      const answer = pt(2 * m - x, y);
      const wrong = distinct(answer, [pt(x, 2 * m - y), pt(m, y), pt(2 * m - x + 1, y), pt(x, y)], 3, (k) => pt(2 * m - x + k, y));
      return pickAsk(rng, answer, wrong, "reflectPoint", { p: pt(x, y), m });
    }
    case "reflectAxis": {
      const sx = rng() < 0.5 ? -1 : 1;
      const sy = rng() < 0.5 ? -1 : 1;
      const a = pt(sx * x, sy * y);
      const overX = rng() < 0.5;
      const answer = overX ? pt(sx * x, -sy * y) : pt(-sx * x, sy * y);
      const wrong = distinct(answer, [pt(-sx * x, -sy * y), pt(sx * x, sy * y), overX ? pt(-sx * x, sy * y) : pt(sx * x, -sy * y), pt(sy * y, sx * x)], 3, (k) => pt(sx * x + k, sy * y));
      return pickAsk(rng, answer, wrong, "reflectAxis", { p: a, $axis: overX ? "wf.xaxis" : "wf.yaxis" });
    }
    case "mirrorLine": {
      const m = ri(rng, 2, 6);
      const d = ri(rng, 1, 3);
      return key(rng, m, "mirrorWhere", { a: pt(m - d, y), b: pt(m + d, y) }, `(${m - d} + ${m + d}) ÷ 2`, { spread: 2 });
    }
    default: {
      const answer = pt(y, -x);
      const wrong = distinct(answer, [pt(-y, x), pt(-x, -y), pt(y, x), pt(x, -y)], 3, (k) => pt(y + k, -x));
      return pickAsk(rng, answer, wrong, "rotatePoint", { p: pt(x, y) });
    }
  }
}

// ---------------------------------------------------------------- scale and enlargement

function scale(rng: Rng, l: Level, kind: string): Ask {
  switch (kind) {
    case "map": {
      const per = pick(rng, [2, 5, 10, 20, 50]);
      const cm = ri(rng, 2, 9);
      return key(rng, per * cm, "mapScale", { per, cm }, `${cm} × ${per}`, { suffix: "km", spread: per });
    }
    case "ratio": {
      const pairs: [string, number][] = [["1:100", 1], ["1:1000", 10], ["1:10000", 100], ["1:50000", 500], ["1:100000", 1000]];
      const [ratio, metres] = pick(rng, pairs);
      const label = (m: number): string => `${m} m`;
      return pickAsk(rng, label(metres), pairs.filter(([r]) => r !== ratio).map(([, m]) => label(m)).slice(0, 3), "scaleMeaning", { ratio });
    }
    case "room": {
      const per = pick(rng, [50, 100, 200]);
      const metres = ri(rng, 2, 8);
      return key(rng, (metres * 100) / per, "roomPlan", { per, metres }, `${metres * 100} ÷ ${per}`, { suffix: "cm", dot: true, places: Number.isInteger((metres * 100) / per) ? 0 : 1, spread: 2 });
    }
    case "enlarge": {
      const k = ri(rng, 2, 5);
      const side = ri(rng, 2, 8);
      return key(rng, k * side, "enlargeSide", { k, side }, `${k} × ${side}`, { spread: k });
    }
    case "shrink": {
      const half = rng() < 0.5;
      const side = half ? ri(rng, 2, 9) * 2 : ri(rng, 2, 6) * 3;
      return key(rng, half ? side / 2 : side / 3, "shrinkSide", { f: half ? "1/2" : "1/3", side }, `${side} ÷ ${half ? 2 : 3}`, { spread: 2 });
    }
    case "similar": {
      const [a, b, c] = [ri(rng, 2, 5), ri(rng, 3, 6), ri(rng, 4, 7)] as [number, number, number];
      const k = ri(rng, 2, 3);
      const yes = rng() < 0.5;
      const second = yes ? [a * k, b * k, c * k] : [a * k, b * k, c * k + pick(rng, [1, -1])];
      return yesNo(rng, yes, "similarQ", { s1: `${a}, ${b}, ${c}`, s2: second.join(", ") });
    }
    case "factor": {
      const k = ri(rng, 2, 6);
      const small = ri(rng, 2, 7);
      return key(rng, k, "findFactor", { small, big: small * k }, `${small * k} ÷ ${small}`, { spread: 2 });
    }
    default: {
      const k = ri(rng, 2, 5);
      const side = ri(rng, 2, 4);
      return key(rng, side * side * k * k, "areaScaled", { side, k }, `(${side} × ${k})²`, { suffix: "cm²", spread: 4 });
    }
  }
}

export function rollWayfinder(spec: PosSpec, rng: Rng, l: Level): Ask {
  switch (spec.family) {
    case "place": return place(rng, l, spec.kind);
    case "toyroom": return toyRoom(rng, l);
    case "wordbaskets": return wordBaskets(rng, l);
    case "balldrop": return ballDrop(rng, l);
    case "stageswap": return stageSwap(rng, l);
    case "copy": return copy(rng, l);
    case "copyshelf": return copyShelf(rng, l);
    case "towercopy": return towerCopy(rng, l);
    case "sealswim": return sealSwim(rng, l);
    case "dancemaker": return danceMaker(rng, l);
    case "teddystones": return teddyStones(rng, l);
    case "roborun": return roboRun(rng, l);
    case "notedrive": return noteDrive(rng, l);
    case "mapgap": return mapGap(rng, l);
    case "turn": return turn(rng, l, spec.kind);
    case "route": return route(rng, l, spec.kind);
    case "coord": return coord(rng, l, spec.kind);
    case "transform": return transform(rng, l, spec.kind);
    case "scale": return scale(rng, l, spec.kind);
  }
}

void opts;

/** One game of this world. An activity imports it from here, so it only brings this world's rules with it. */
export const defineWorldGame = worldGameDefiner(rollWayfinder);
