import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { SceneView } from "@learncoreskills/activity-ui";
import type { defineActivity } from "@learncoreskills/activity-kit";

import "../../registerScenes.js";
import { boatText } from "../../world-games/bridges.js";
import { CUBE_STEPS, landing } from "../../world-games/cubepath.js";
import { CLIP_STEPS, slide } from "../../world-games/mindgap.js";
import { ROAD_BINS, type RoadBin, type RoadForm } from "../../world-games/roadsort.js";
import { solvePath, type PathForm, type PathRequest } from "../../world-games/pathbuild.js";
import { RULER_START, STEP, TURN, solveBridges, type Point as BridgePoint } from "../../world-games/rulerbridge.js";
import { across, endPeg, type StringPuzzle } from "../../world-games/stringtight.js";
import { pieceName as splitName, splitDots, splitPieces, splitPlan, type FigureId, type PieceName } from "../../world-games/splitter.js";
import { DIGITS, keysFor } from "../../world-games/teenwrite.js";
import { flipShape, shapeKey, turned } from "../../world-games/wontfit.js";
import type { RopeKind } from "../../world-games/shaperopes.js";
import { stoneRoute, type Stone } from "../../world-games/shapestones.js";
import { truthOf, type RampTurn } from "../../world-games/slideramp.js";
import { solveTray, trayThingKey, type TrayThing } from "../../world-games/tilttray.js";
import { solveTower, towerThingKey, turnedPose, type TowerThing } from "../../world-games/towerup.js";
import { pieceName, solveFill, TURNS, type FillPiece } from "../../world-games/jigfill.js";
import { judgeGlass, pairs, type GlassPiece } from "../../world-games/seaglass.js";
import { docks, spin, type Point } from "../../world-games/slidejoin.js";
import { LANGS, seedsUpTo } from "../../testDepth.js";
import { homeOf, type HoopShape } from "../../world-games/hoops.js";
import { badgeName, cabinCell } from "../../world-games/carrollcabin.js";
import { fitsHoop, inHoop, LASSO_SPOTS } from "../../world-games/hooplasso.js";
import type { LassoHoop, LassoToken } from "./types.js";
import { fitsSign } from "../../world-games/mysteryhoops.js";
import { solveRule, type RuleGoal, type RuleKite } from "../../world-games/ownrule.js";
import type { CabinAxis, CabinBadge, HoopBalloon } from "./types.js";
import { photoName, signFor, type DuckPhoto } from "../../world-games/ducksigns.js";
import { answerFor, type Race } from "../../world-games/racejudge.js";
import type { BeaverSign } from "../../world-games/signfix.js";
import { GLYPHS } from "../../world-games/numtrace.js";
import { stoneMoves, stoneName, STONE_STEP, type StoneCall } from "../../world-games/teddystones.js";
import { runEnd, squareName, type RunCard } from "../../world-games/roborun.js";
import { solveNote, type Garden } from "../../world-games/notedrive.js";
import { fill, reaches, type Card } from "../../world-games/mapgap.js";

// Every converted world activity is played through the real scene: the test reads the scene the activity
// presents, solves it by tapping like a child would, and checks the activity accepts what the scene sent.
// The work is split over worlds1..8.test.tsx so it runs in parallel; each file loads only its own share.

export const SHARDS = 8;

type Plugin = ReturnType<typeof defineActivity>;
const loaders = import.meta.glob("../../../islands/*/activities/*/index.ts") as Record<
  string,
  () => Promise<{ default: Plugin }>
>;
const sources = import.meta.glob("../../../islands/*/activities/*/index.ts", {
  eager: true,
  query: "?raw",
  import: "default",
}) as Record<string, string>;

const worldPaths = Object.keys(sources)
  .filter((path) => sources[path]!.includes("defineWorldGame"))
  .sort();

const user = userEvent.setup({ delay: null });
const click = async (name: string | RegExp) => user.click(screen.getByRole("button", { name }));

type Scene = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

async function solve(scene: Scene, correct: string): Promise<void> {
  const ui = scene["ui"] as Record<string, string>;
  switch (scene["game"]) {
    case "pick": {
      const label = (scene["options"] as { id: string; label: string }[]).find(
        (o) => o.id === correct,
      )!.label;
      await user.click(
        within(screen.getByRole("group", { name: ui["title"] })).getByRole("button", {
          name: label,
        }),
      );
      return;
    }
    case "sort": {
      const items = scene["items"] as { id: string; label: string }[];
      const bins = scene["bins"] as { id: string; label: string }[];
      for (const pair of correct.split(",")) {
        const [itemId, binId] = pair.split("=") as [string, string];
        const item = items.find((i) => i.id === itemId)!;
        const bin = bins.find((b) => b.id === binId)!;
        await user.click(
          within(screen.getByRole("group", { name: ui["pile"] })).getByRole("button", {
            name: item.label,
          }),
        );
        await click(`${ui["bin"]} ${bin.label}`);
      }
      return;
    }
    case "order": {
      const items = scene["items"] as { id: string; label: string }[];
      for (const id of correct.split(",")) {
        const label = items.find((i) => i.id === id)!.label;
        await user.click(
          within(screen.getByRole("group", { name: ui["yard"] })).getByRole("button", {
            name: label,
          }),
        );
      }
      await click(ui["go"]!);
      return;
    }
    case "hooplasso": {
      const words = scene["words"] as Record<string, string>;
      const hoops = scene["hoops"] as LassoHoop[];
      const tokens = scene["tokens"] as LassoToken[];
      for (const [i, hoop] of hoops.entries()) {
        const [x, y] = LASSO_SPOTS.find((spot) => tokens.every((t) => inHoop(t, spot) === fitsHoop(t, hoops[i]!)))!;
        await click(`${words["choose"]}: ${hoop.sign}`);
        for (let n = hoop.start[0]; n !== x; n += Math.sign(x - n)) await click(words[x > n ? "right" : "left"]!);
        for (let n = hoop.start[1]; n !== y; n += Math.sign(y - n)) await click(words[y > n ? "down" : "up"]!);
      }
      await click(ui["go"]!);
      return;
    }
    case "carrollcabin": {
      const words = scene["words"] as Record<string, string>;
      const down = scene["down"] as CabinAxis;
      const across = scene["across"] as CabinAxis;
      for (const b of scene["badges"] as CabinBadge[]) {
        const cell = cabinCell(b, down, across);
        if (b.start === cell) continue;
        await click(badgeName(words, b, scene["sized"] as boolean));
        await click(`${words["put"]}: ${cell[0] === "y" ? down.yes : down.no}, ${cell[1] === "y" ? across.yes : across.no}`);
      }
      await click(ui["go"]!);
      return;
    }
    case "mysteryhoops": {
      const words = scene["words"] as { put: string; hoopA: string; hoopB: string };
      const fresh = scene["fresh"] as HoopBalloon[];
      const rule = scene["rule"] as string;
      for (const b of fresh) {
        await click(b.name);
        await click(`${words.put} ${fitsSign(b, rule) ? words.hoopA : words.hoopB}`);
      }
      await click((scene["signs"] as { id: string; text: string }[]).find((s) => s.id === rule)!.text);
      await click(ui["go"]!);
      return;
    }
    case "ownrule": {
      const words = scene["words"] as Record<"put" | "hang" | "hoop1" | "hoop2" | "notName", string>;
      const kites = scene["kites"] as RuleKite[];
      const cards = scene["cards"] as { id: string; text: string }[];
      const { placed, signs } = solveRule(kites, cards.map((c) => c.id), scene["goal"] as RuleGoal);
      const hoops = [words.hoop1, words.hoop2];
      for (const k of kites) {
        await click(k.name);
        await click(`${words.put} ${hoops[placed[k.id]!]}`);
      }
      for (const [h, sign] of signs.entries()) {
        await click(cards.find((c) => c.id === sign.card)!.text);
        await click(`${words.hang} ${hoops[h]}`);
        if (sign.not) await click(`${words.notName} ${hoops[h]}`);
      }
      await click(ui["go"]!);
      return;
    }
    case "keychest": {
      const words = scene["words"] as Record<"number" | "plus" | "minus" | "times" | "divide", string>;
      const [, a, op, b, n] = /^(\d+)([+\-*/])(\d+)=(\d+)$/.exec(correct)!;
      await click(`${words.number} ${a}`);
      await click(words[op === "+" ? "plus" : op === "-" ? "minus" : op === "*" ? "times" : "divide"]);
      await click(`${words.number} ${b}`);
      for (const digit of n!) await click(digit);
      await click(ui["go"]!);
      return;
    }
    case "keypad": {
      for (const ch of correct)
        await click(ch === "-" ? ui["minus"]! : ch === "." ? ui["dot"]! : ch);
      await click(ui["go"]!);
      return;
    }
    case "tray": {
      const pieces = scene["pieces"] as { value: number; label: string }[];
      for (const v of correct.split(","))
        await click(`${ui["add"]} ${pieces.find((p) => p.value === Number(v))!.label}`);
      await click(ui["go"]!);
      return;
    }
    case "clock": {
      const [h, m] = correct.split(":").map(Number) as [number, number];
      const hours = (((h - scene["startH"]) % 12) + 12) % 12;
      const minutes = ((((m - scene["startM"]) % 60) + 60) % 60) / scene["step"];
      for (let i = 0; i < hours; i++) await click(ui["hourUp"]!);
      for (let i = 0; i < minutes; i++) await click(ui["minUp"]!);
      await click(ui["set"]!);
      return;
    }
    case "hop": {
      const tick = (scene["ticks"] as { id: string; label: string }[]).find(
        (t) => t.id === correct,
      )!;
      await user.click(
        within(screen.getByRole("group", { name: ui["title"] })).getByRole("button", {
          name: tick.label,
        }),
      );
      await click(ui["go"]!);
      return;
    }
    case "duel": {
      if (correct === "eq") await click(ui["same"]!);
      else await click((scene[correct] as { label: string }).label);
      return;
    }
    case "ashore": {
      const need = scene["need"] as Record<string, number>;
      const animals = scene["animals"] as Record<string, { name: string }>;
      const words = scene["words"] as { sea: string; count: string };
      for (const [kind, n] of Object.entries(need))
        for (let i = 0; i < n; i++)
          await user.click(
            within(screen.getByRole("group", { name: words.sea })).getAllByRole("button", {
              name: animals[kind]!.name,
            })[0]!,
          );
      await user.click(
        within(screen.getByRole("group", { name: words.count })).getByRole("button", {
          name: correct.split("-")[1]!,
        }),
      );
      await click(ui["go"]!);
      return;
    }
    case "coconutraft": {
      const words = scene["words"] as { push1: string; push2: string; count: string };
      for (let i = 0; i < (scene["islands"] as number[]).length; i++) await click(i === 0 ? words.push1 : words.push2);
      await user.click(
        within(screen.getByRole("group", { name: words.count })).getByRole("button", { name: correct }),
      );
      await click(ui["go"]!);
      return;
    }
    case "mixup": {
      const frames = scene["frames"] as { id: string; label: string }[];
      const words = scene["words"] as { here: string };
      const ids = frames.map((f) => f.id);
      for (let from = 0; from < ids.length; from++)
        for (let to = 0; to < ids.length; to++) {
          const next = [...ids];
          next.splice(to, 0, ...next.splice(from, 1));
          if (from === to || next.join(",") !== correct) continue;
          await click(frames[from]!.label);
          await click(`${words.here} ${to + 1}: ${frames[to]!.label}`);
          await click(ui["go"]!);
          return;
        }
      return;
    }
    case "spotlight": {
      const cards = scene["cards"] as { id: string; name: string }[];
      const words = scene["words"] as { hand: string; toB: string; toN: string; toL: string };
      const drop: Record<string, string> = { b: words.toB, n: words.toN, l: words.toL };
      const sides = correct.split(",");
      for (const [i, c] of cards.entries()) {
        await user.click(within(screen.getByRole("group", { name: words.hand })).getByRole("button", { name: c.name }));
        await click(drop[sides[i]!]!);
      }
      await click(ui["go"]!);
      return;
    }
    case "sunmoon": {
      const cards = scene["cards"] as { id: string; text: string; at: string }[];
      const baskets = scene["baskets"] as { id: string; name: string }[];
      for (const pair of correct.split(",")) {
        const [id, part] = pair.split("=");
        const card = cards.find((c) => c.id === id)!;
        if (card.at === part) continue;
        await click(card.text);
        await click(baskets.find((b) => b.id === part)!.name);
      }
      await click(ui["go"]!);
      return;
    }
    case "daystones": {
      const path = scene["path"] as { id: string }[];
      const tiles = scene["tiles"] as { id: string; name: string }[];
      const words = scene["words"] as { stone: string };
      for (const [i, id] of correct.split(",").entries()) {
        if (path[i]!.id) continue;
        await click(tiles.find((t) => t.id === id)!.name);
        await click(`${words.stone} ${i + 1}`);
      }
      await click(ui["go"]!);
      return;
    }
    case "tornpage": {
      const scraps = scene["scraps"] as { id: string; name: string }[];
      const words = scene["words"] as { hole: string };
      for (const [k, id] of correct.split(",").entries()) {
        await click(scraps.find((s) => s.id === id)!.name);
        await click(`${words.hole} ${k + 1}`);
      }
      await click(ui["go"]!);
      return;
    }
    case "weeksong": {
      const waves = scene["waves"] as { id: string; name: string }[][];
      for (const [i, id] of correct.split("|").entries()) await click(waves[i]!.find((n) => n.id === id)!.name);
      await click(ui["go"]!);
      return;
    }
    case "daydoors": {
      const cards = scene["cards"] as { id: string; name: string }[];
      const doors = scene["doors"] as { id: string; name: string }[];
      for (const pair of correct.split(",")) {
        const [id, door] = pair.split("=");
        await click(cards.find((c) => c.id === id)!.name);
        await click(doors.find((d) => d.id === door)!.name);
      }
      await click(ui["go"]!);
      return;
    }
    case "howlong": {
      const cards = scene["cards"] as { id: string; name: string }[];
      const words = scene["words"] as Record<string, string>;
      if (scene["mode"] === "sort") {
        const sides = scene["sides"] as { id: string; name: string }[];
        for (const pair of correct.split(",")) {
          const [id, side] = pair.split("=");
          await click(cards.find((c) => c.id === id)!.name);
          await click(sides.find((s) => s.id === side)!.name);
        }
      } else {
        const name = cards.find((c) => c.id === correct)!.name;
        if (scene["mode"] === "watch") {
          await click(words["go"]!);
          await waitFor(() => expect(screen.getByRole("button", { name })).toHaveProperty("disabled", false), { timeout: 8000 });
        }
        await click(name);
      }
      await click(ui["go"]!);
      return;
    }
    case "dunerace": {
      const racers = scene["racers"] as { id: string; name: string }[];
      const timers = scene["timers"] as { id: string; name: string }[];
      const words = scene["words"] as Record<string, string>;
      if (scene["mode"] === "flags") {
        for (const id of correct === "none" ? [] : correct.split("+")) await click(racers.find((r) => r.id === id)!.name);
      } else if (scene["mode"] === "racer") {
        await click(racers.find((r) => r.id === correct)!.name);
      } else {
        await click(`${words["sand"]!}: ${timers.find((t) => t.id === correct)!.name}`);
      }
      await click(words["flip"]!);
      return;
    }
    case "calcorner": {
      const stickers = scene["stickers"] as { id: string; cell: number; name: string }[];
      const dates = scene["dates"] as number[];
      const choices = scene["choices"] as { id: string; name: string }[];
      const words = scene["words"] as Record<string, string>;
      for (const part of correct.split(",")) {
        const [id, value] = part.split("=") as [string, string];
        if (id === "ring") {
          const sticker = stickers.find((s) => s.cell === Number(value));
          await click(`${words["day"]!} ${String(dates[Number(value)])}${sticker ? ` ${sticker.name}` : ""}`);
          continue;
        }
        await user.click(within(screen.getByRole("group", { name: stickers.find((s) => s.id === id)!.name })).getByRole("button", { name: choices.find((c) => c.id === value)!.name }));
      }
      await click(ui["go"]!);
      return;
    }
    case "skydial": {
      const settings = scene["settings"] as { id: string; name: string }[];
      const words = scene["words"] as Record<string, string>;
      for (const part of correct.split(",")) {
        await user.click(within(screen.getByRole("group", { name: words["dial"]! })).getByRole("button", { name: settings.find((s) => s.id === part)!.name }));
        await click(words["set"]!);
      }
      return;
    }
    case "timewords": {
      const words = scene["words"] as Record<string, string>;
      for (const [i, w] of correct.split(",").entries()) {
        await user.click(within(screen.getByRole("group", { name: words["bank"]! })).getByRole("button", { name: words[w]! }));
        await user.click(within(screen.getByRole("group", { name: `${words["gap"]} ${String(i + 1)}` })).getByRole("button", { name: `${words["gap"]} ${String(i + 1)}: ${words["blank"]}` }));
      }
      await click(ui["go"]!);
      return;
    }
    case "caravan": {
      const cards = scene["cards"] as { id: string; label: string }[];
      await click(cards.find((c) => c.id === correct)!.label);
      await click(ui["go"]!);
      return;
    }
    case "beads": {
      const bowl = scene["bowl"] as { id: string; name: string }[];
      const words = scene["words"] as { bowl: string };
      for (const id of correct.split(","))
        await user.click(
          within(screen.getByRole("group", { name: words.bowl })).getByRole("button", {
            name: bowl.find((b) => b.id === id)!.name,
          }),
        );
      await click(ui["go"]!);
      return;
    }
    case "jobdocks": {
      const tools = scene["tools"] as { id: string; name: string }[];
      const words = scene["words"] as { tools: string };
      for (const id of correct.split(","))
        await user.click(
          within(screen.getByRole("group", { name: words.tools })).getByRole("button", {
            name: tools.find((t) => t.id === id)!.name,
          }),
        );
      await click(ui["go"]!);
      return;
    }
    case "wordwagons": {
      const wagons = scene["wagons"] as { things: { name: string; facts: string[] }[]; tags: { text: string }[] }[];
      const words = scene["words"] as { wagon: string; left: string; right: string };
      const sides = correct.split("-").map(Number);
      let tag = 0;
      for (const [w, wagon] of wagons.entries()) {
        const at = `${words.wagon} ${w + 1}`;
        for (const t of wagon.tags) {
          const side = sides[tag++]!;
          const thing = wagon.things[side]!;
          await click(`${t.text}, ${at}`);
          await click([at, side === 0 ? words.left : words.right, thing.name, ...thing.facts].join(", "));
        }
      }
      await click(ui["go"]!);
      return;
    }
    case "gatesorter": {
      const bins = scene["bins"] as { id: string; label: string }[];
      const words = scene["words"] as { try: string; send: string };
      for (const pair of correct.split(",")) {
        const bin = bins.find((b) => b.id === pair.split("=")[1])!;
        await click(words.try);
        await click(`${words.send} ${bin.label}`);
      }
      await click(ui["go"]!);
      return;
    }
    case "lengthladder": {
      const things = scene["things"] as { id: string; name: string }[];
      const words = scene["words"] as { rung: string; empty: string; push: string };
      for (const [i, id] of correct.split(",").entries()) {
        const { name } = things.find((t) => t.id === id)!;
        await click(name);
        await click(`${words.rung} ${i + 1}, ${words.empty}`);
        if (scene["snap"] !== true) await click(`${words.push} ${name}`);
      }
      await click(ui["go"]!);
      return;
    }
    case "startline": {
      const rows = scene["rows"] as { id: string; name: string; start: number; curl?: number }[];
      const words = scene["words"] as { left: string; right: string; pull: string };
      for (const row of rows) {
        if (row.curl !== undefined) await click(`${words.pull} ${row.name}`);
        const steps = (scene["line"] as number) - row.start;
        // Tap towards the line until the left end sits on it (pulling straight may have nudged the thing).
        const bar = () => screen.getByRole("img", { name: new RegExp(`^${row.name},`) }).style.left;
        const goal = `${((scene["line"] as number) / (scene["track"] as number)) * 100}%`;
        for (let n = 0; n <= Math.abs(steps) + 10 && bar() !== goal; n++) {
          const past = parseFloat(bar()) > parseFloat(goal);
          await click(`${past ? words.left : words.right} ${row.name}`);
        }
      }
      const choices = scene["choices"] as { id: string; label: string }[];
      await click(choices.find((c) => c.id === correct)!.label);
      return;
    }
    case "seesaw": {
      const things = scene["things"] as { id: string; name: string }[];
      const words = scene["words"] as { put: string };
      for (const id of scene["need"] as string[])
        await click(`${words.put} ${things.find((t) => t.id === id)!.name}`);
      const choices = scene["choices"] as { id: string; label: string }[];
      await click(choices.find((c) => c.id === correct)!.label);
      return;
    }
    case "springpads": {
      const loads = scene["loads"] as { id: string; name: string }[];
      const bins = scene["bins"] as { id: string; label: string }[];
      const words = scene["words"] as { drop: string };
      for (const pair of correct.split(",")) {
        const [id, bin] = pair.split("=");
        await click(`${words.drop} ${loads.find((x) => x.id === id)!.name}`);
        await click(bins.find((b) => b.id === bin)!.label);
      }
      await click(ui["go"]!);
      return;
    }
    case "windy": {
      const roofs = scene["roofs"] as { things: { id: string; name: string }[] }[];
      const words = scene["words"] as { wind: string };
      const taps = correct.split(",");
      for (const [i, roof] of roofs.entries()) {
        await click(words.wind);
        await click(roof.things.find((t) => t.id === taps[i])!.name);
      }
      await click(ui["go"]!);
      return;
    }
    case "zoomtool": {
      const lenses = scene["lenses"] as { id: string; look: string }[];
      const words = scene["words"] as { next: string };
      const taps = correct.split(",");
      for (const [i, id] of taps.entries()) {
        await click(lenses.find((x) => x.id === id)!.look);
        if (i < taps.length - 1) await click(words.next);
      }
      await click(ui["go"]!);
      return;
    }
    case "fitmiddle": {
      const pieces = scene["pieces"] as { id: string; v: number }[];
      const words = scene["words"] as { item: string; size: string };
      for (const id of correct.split(",")) {
        const i = pieces.findIndex((p) => p.id === id);
        await click(`${words.item} ${i + 1}: ${words.size} ${pieces[i]!.v}`);
      }
      await click(ui["go"]!);
      return;
    }
    case "parcelparade": {
      const things = scene["things"] as { id: string; name: string }[];
      const words = scene["words"] as { spot: string; star: string };
      const middle = scene["task"] === "middle";
      for (const [i, id] of correct.split(",").entries()) {
        await click(things.find((t) => t.id === id)!.name);
        await click(middle ? `${words.spot} ${(things.length + 1) / 2} ${words.star}` : `${words.spot} ${i + 1}`);
      }
      await click(ui["go"]!);
      return;
    }
    case "sizetrain": {
      const cars = scene["cars"] as { id: string; name: string }[];
      const words = scene["words"] as { flag: string };
      const [list, flagged] = correct.split("|");
      const wagon = (id: string) => click(new RegExp(`^${cars.find((c) => c.id === id)!.name},`));
      let now = cars.map((c) => c.id);
      for (const [i, id] of list!.split(",").entries()) {
        if (now[i] === id) continue;
        await wagon(id);
        await wagon(now[i]!);
        now = [...now.slice(0, i), id, ...now.slice(i).filter((x) => x !== id)];
      }
      if (flagged !== undefined) {
        await click(words.flag);
        await wagon(flagged);
      }
      await click(ui["go"]!);
      return;
    }
    case "cupmatch": {
      const rounds = scene["rounds"] as { animals: { name: string }[]; cups: { id: string; name: string }[] }[];
      const words = scene["words"] as { next: string };
      const taps = correct.split(",");
      let n = 0;
      for (const [r, round] of rounds.entries()) {
        for (const animal of round.animals) {
          const id = taps[n++];
          await click(round.cups.find((c) => c.id === id)!.name);
          await click(animal.name);
        }
        if (r < rounds.length - 1) await click(words.next);
      }
      await click(ui["go"]!);
      return;
    }
    case "tipjug": {
      type V = { name: string };
      const benches = scene["benches"] as { from: "a" | "b"; a: V; b: V }[];
      const words = scene["words"] as Record<string, string>;
      const taps = correct.split(",");
      for (const [i, bench] of benches.entries()) {
        const got = taps[i]!;
        await click(`${words["pour"]}: ${bench[bench.from].name}`);
        await click(got === "a" || got === "b" ? bench[got].name : words[got]!);
      }
      await click(ui["go"]!);
      return;
    }
    case "fruitbasket": {
      const piles = scene["piles"] as { name: string; count: number }[];
      const words = scene["words"] as { put: string };
      for (const pile of piles)
        for (let i = 0; i < pile.count; i++) await user.click(screen.getAllByRole("button", { name: `${words.put}: ${pile.name}` })[0]!);
      await click(correct);
      await click(ui["go"]!);
      return;
    }
    case "robotcount": {
      const words = scene["words"] as { next: string; oops: string };
      const [at, n] = correct.split("-");
      for (let i = 0; i < Number(at); i++) await click(words.next);
      await click(words.oops);
      await click(n!);
      await click(ui["go"]!);
      return;
    }
    case "lasttag": {
      const words = scene["words"] as { count: string; tags: string };
      const groups = scene["groups"] as { order: number[] }[];
      const total = groups.reduce((sum, g) => sum + g.order.length, 0);
      for (let i = 0; i < total; i++) await click(words.count);
      await user.click(
        within(screen.getByRole("group", { name: words.tags })).getByRole("button", { name: correct }),
      );
      await click(ui["go"]!);
      return;
    }
    case "tidecrabs": {
      const words = scene["words"] as { send: string; wave: string; answer: string };
      if (scene["mode"] === "send") {
        for (let i = 1; i <= Number(scene["take"]); i++) await click(`${words.send} ${String(i)}`);
      } else await click(words.wave);
      await click(`${words.answer}: ${correct}`);
      return;
    }
    case "signbridge": {
      const words = scene["words"] as { plus: string; minus: string };
      for (const sign of correct) await click(sign === "p" ? words.plus : words.minus);
      await click(ui["go"]!);
      return;
    }
    case "skygate": {
      const words = scene["words"] as { picture: string };
      for (const id of correct) await click(`${words.picture} ${String("abcd".indexOf(id) + 1)}`);
      await click(ui["go"]!);
      return;
    }
    case "nibbles": {
      const words = scene["words"] as { add: string };
      for (let i = 0; i < Number(correct); i++) await click(words.add);
      await click(ui["go"]!);
      return;
    }
    case "hands": {
      const words = scene["words"] as { finger: string; up: string; down: string; next: string; answer: string };
      // "<fingers after each part>n<number>": move fingers to each count, go to the next part, tap the number.
      const [parts, n] = correct.split("n") as [string, string];
      const counts = parts.split("-").map(Number);
      let now = 0;
      for (const [part, target] of counts.entries()) {
        for (; now < target; now++) await click(`${words.finger} ${String(now + 1)}: ${words.down}`);
        for (; now > target; now--) await click(`${words.finger} ${String(now)}: ${words.up}`);
        if (part < counts.length - 1) await click(words.next);
      }
      await click(`${words.answer} ${n}`);
      return;
    }
    case "tentray": {
      const words = scene["words"] as { spare: string; shut: string; done: string; say: string };
      if (scene["mode"] === "dark") await click(words.shut);
      for (let i = 0; i < Number(correct); i++) await click(`${words.spare} 1`);
      await click(scene["mode"] === "fill" ? `${words.say} ${correct}` : words.done);
      return;
    }
    case "factfish": {
      const words = scene["words"] as { fish: string };
      for (const n of correct.split(" ")) await click(`${words.fish} ${n}`);
      return;
    }
    case "factcrates": {
      const words = scene["words"] as { crate: string };
      const crates = scene["crates"] as string[];
      for (const k of correct.split(" ")) await click(`${words.crate} ${crates[Number(k)]!}`);
      await click((scene["ui"] as { go: string }).go);
      return;
    }
    case "shellpop": {
      const words = scene["words"] as { shell: string; none: string; number: string };
      const tokens = correct.split(" ");
      // The picked shell changes its name, so the second click finds its partner even when both show 5.
      const tapShell = async (n: string) => user.click(screen.getAllByRole("button", { name: `${words.shell} ${n}` })[0]!);
      for (const pair of tokens.filter((t) => t.includes("+"))) {
        const [a, b] = pair.split("+") as [string, string];
        await tapShell(a);
        await tapShell(b);
      }
      if (scene["mode"] === "pop" || scene["mode"] === "spare") return;
      await click(words.none);
      for (const named of tokens.filter((t) => t.includes(">"))) await click(`${words.number} ${named.split(">")[1]!}`);
      return;
    }
    case "ferry": {
      const words = scene["words"] as { friend: string; call: string; said: string };
      if (scene["mode"] === "flag") {
        await click(`${words.call} ${correct}`);
        return;
      }
      for (let i = 0; i < Number(correct); i++) await click(`${words.friend} 1`);
      await click(ui["go"]!);
      await click(`${words.said} ${correct}`);
      return;
    }
    case "signboard": {
      const words = scene["words"] as { tile: string };
      // "3 + 2 = 5": tap a tile for each box ("=" only when the sign does not already show it), then check.
      for (const token of correct.split(" ")) {
        if (token !== "=" || scene["equals"] === true) await click(`${words.tile} ${token}`);
      }
      await click(ui["go"]!);
      return;
    }
    case "storylines": {
      const words = scene["words"] as { story: string; sentence: string };
      const sentences = scene["sentences"] as { id: string; label: string }[];
      // "<sentence of story A>;<B>;<C>": pick up each story, tap its sentence, then check.
      for (const [i, id] of correct.split(";").entries()) {
        await click(new RegExp(`^${words.story} ${"ABC"[i]!}\\.`));
        await click(`${words.sentence} ${sentences.find((s) => s.id === id)!.label}`);
      }
      await click(ui["go"]!);
      return;
    }
    case "sketch": {
      const words = scene["words"] as { spot: string; empty: string; dot: string; answer: string };
      // "<dots>x<crossed>n<number>": draw the missing dots, cross some out, tap the number.
      const [dots, crossed, n] = correct.split(/[xn]/).map(Number) as [number, number, number];
      for (let i = Number(scene["prefilled"]) + 1; i <= dots; i++) await click(`${words.spot} ${String(i)}: ${words.empty}`);
      for (let i = 1; i <= crossed; i++) await click(`${words.spot} ${String(i)}: ${words.dot}`);
      await click(`${words.answer} ${String(n)}`);
      return;
    }
    case "shellflash": {
      const words = scene["words"] as { look: string; space: string; done: string };
      await click(words.look);
      for (let i = 1; i <= Number(correct); i++) await click(`${words.space} ${String(i)}`);
      await click(words.done);
      return;
    }
    case "tenflash": {
      const words = scene["words"] as { look: string; space: string; done: string };
      await click(words.look);
      for (let i = 1; i <= Number(correct); i++) await click(`${words.space} ${String(i)}`);
      await click(words.done);
      return;
    }
    case "zerogate": {
      const words = scene["words"] as { card: string; tag: string; gate: string; reeds: string };
      const cards = scene["cards"] as { id: string; face: string; name?: string }[];
      const nameOf = (id: string) => {
        const card = cards.find((c) => c.id === id)!;
        return card.name ?? card.face;
      };
      // "c0=in,c1=out;c0": put each card in its place, then tap the card that tells how many.
      const [sorting = "", picked = ""] = correct.split(";");
      for (const pair of sorting.split(",")) {
        const [id = "", place] = pair.split("=");
        await click(`${words.card} ${nameOf(id)}`);
        await click(place === "in" ? words.gate : words.reeds);
      }
      await click(`${words.tag} ${nameOf(picked)}`);
      await click(ui["go"]!);
      return;
    }
    case "creektwins": {
      const words = scene["words"] as { pad: string; pond: string; fish: string; check: string };
      const ponds = scene["ponds"] as { n: number }[];
      // Draw each line in "3-3+7-7" by tapping the number, then its pond.
      for (const line of correct.split("+")) {
        const [number = "", fish = ""] = line.split("-");
        const at = ponds.findIndex((p) => p.n === Number(fish));
        await click(`${words.pad} ${number}`);
        await click(`${words.pond} ${String(at + 1)}, ${words.fish}: ${fish}`);
      }
      await click(words.check);
      return;
    }
    case "numbertag": {
      const words = scene["words"] as { keys: string; check: string };
      for (const digit of correct)
        await user.click(within(screen.getByRole("group", { name: words.keys })).getByRole("button", { name: digit }));
      await click(words.check);
      return;
    }
    case "numberhunt": {
      const words = scene["words"] as { card: string; dots: string; leaf: string; check: string };
      const cards = scene["cards"] as { n: number; covered: boolean }[];
      // Lift every leaf, then catch the cards in "1+4".
      for (const [i, card] of cards.entries()) if (card.covered) await click(`${words.leaf} ${String(i + 1)}`);
      for (const i of correct.split("+").map(Number)) {
        const n = String(cards[i]!.n);
        await click(scene["direction"] === "dots" ? `${words.card} ${String(i + 1)}: ${n}` : `${words.card} ${String(i + 1)}, ${words.dots}: ${n}`);
      }
      await click(words.check);
      return;
    }
    case "gemdoors": {
      const words = scene["words"] as { even: string; odd: string };
      for (const part of correct.split(",")) await click(part.endsWith("=even") ? words.even : words.odd);
      await click(ui["go"]!);
      break;
    }
    case "lonelysock": {
      const words = scene["words"] as Record<"pairs" | "alone" | "wash" | "next", string>;
      for (const [i, c] of [...correct].entries()) {
        if (i > 0) await click(words.next);
        await click(c === "e" ? words.pairs : words.alone);
        await click(words.wash);
      }
      return;
    }
    case "fixpairs": {
      const words = scene["words"] as Record<"yes" | "no" | "next" | "add" | "remove" | "pairsName" | "check", string>;
      const { mode, n, want } = scene as unknown as { mode: string; n: number; want: number };
      const odd = n % 2 === 1;
      await click(odd ? words.yes : words.no);
      await click(words.next);
      // Tier 1 takes either change (here: add); later tiers need the one that gives the pairs asked for.
      const add = mode === "tidy" || want * 2 > n;
      if (odd) await click(add ? words.add : words.remove);
      if (mode !== "goal") {
        await click(words.next);
        await click(`${words.pairsName} ${String(mode === "tidy" ? Math.ceil(n / 2) : want)}`);
      }
      await click(words.check);
      return;
    }
    case "dancepairs": {
      const words = scene["words"] as Record<"spot" | "place" | "yesAlone" | "noAlone" | "pairsName" | "yes" | "no" | "totalName" | "check", string>;
      const { mode, n, pairs, left } = scene as unknown as { mode: string; n: number; pairs: number; left: number };
      const total = mode === "build" ? pairs * 2 + left : n;
      // Fill the spots two by two, then answer.
      for (let k = 0; k < total; k++) await click(`${words.spot} ${String(Math.floor(k / 2) + 1)}, ${words.place} ${String((k % 2) + 1)}`);
      if (mode === "judge") {
        await click(n % 2 === 1 ? words.yesAlone : words.noAlone);
        return;
      }
      if (mode === "count") {
        await click(`${words.pairsName} ${String(Math.floor(n / 2))}`);
        await click(n % 2 === 1 ? words.yes : words.no);
      } else await click(`${words.totalName} ${String(total)}`);
      await click(words.check);
      return;
    }
    case "pairup": {
      const words = scene["words"] as { one: string; two: string; groupA: string; groupB: string; same: string };
      const size = (side: "a" | "b") => (scene[side] as { spots: unknown[] }).spots.length;
      // Join one of each until a group runs out, then tap the answer.
      for (let i = 1; i <= Math.min(size("a"), size("b")); i++) {
        await click(`${words.one} ${String(i)}`);
        await click(`${words.two} ${String(i)}`);
      }
      await click(correct === "a" ? words.groupA : correct === "b" ? words.groupB : words.same);
      return;
    }
    case "morechute": {
      const words = scene["words"] as Record<"more" | "same" | "fewer" | "check", string>;
      // Send each raft down its chute, then check.
      for (const chute of correct.split(",")) await click(words[chute as "more" | "same" | "fewer"]);
      await click(words.check);
      return;
    }
    case "picnic": {
      const words = scene["words"] as { check: string };
      const plates = scene["plates"] as { start: number; words: { add: string; take: string } }[];
      const counts = correct.split(",").map(Number);
      // Put back or add one acorn at a time until every plate matches its card.
      for (const [i, plate] of plates.entries()) {
        for (let n = plate.start; n > counts[i]!; n--) await click(`${plate.words.take} 1`);
        for (let n = plate.start; n < counts[i]!; n++) await click(plate.words.add);
      }
      await click(words.check);
      return;
    }
    case "feedbowl": {
      const words = scene["words"] as { check: string };
      const asks = scene["asks"] as { words: { add: string } }[];
      const counts = correct.split(",").map(Number);
      for (const [i, ask] of asks.entries()) {
        for (let n = 0; n < counts[i]!; n++) await click(ask.words.add);
      }
      await click(words.check);
      return;
    }
    case "leaveboat": {
      const words = scene["words"] as { check: string };
      const riders = scene["riders"] as { words: { off: string } }[];
      const seats = scene["seats"] as number[];
      const stay = correct.split(",").map(Number);
      // Each kind is numbered in seat order: send off the ones after the number that stays.
      for (const [k, rider] of riders.entries()) {
        const many = seats.filter((kind) => kind === k).length;
        for (let n = stay[k]! + 1; n <= many; n++) await click(`${rider.words.off} ${String(n)}`);
      }
      await click(words.check);
      return;
    }
    case "makefair": {
      const words = scene["words"] as { add: string; take: string; check: string };
      const start = (scene["mine"] as { start: number }).start;
      // Take away or add one at a time until the plate matches, then say it is fair.
      for (let n = start; n > Number(correct); n--) await click(`${words.take} 1`);
      for (let n = start; n < Number(correct); n++) await click(words.add);
      await click(words.check);
      return;
    }
    case "emptybasket": {
      const words = scene["words"] as { apple: string; stones: string };
      for (let i = 1; i <= Number(scene["eats"]); i++) await click(`${words.apple} ${String(i)}`);
      await user.click(
        within(screen.getByRole("group", { name: words.stones })).getByRole("button", { name: correct }),
      );
      return;
    }
    case "stillsame": {
      const words = scene["words"] as { ring: string; same: string; different: string };
      await click(words.ring);
      const name = correct === "same" ? words.same : words.different;
      // The answers open once the ducks have finished moving.
      await waitFor(() => expect((screen.getByRole("button", { name }) as HTMLButtonElement).disabled).toBe(false), { timeout: 5_000 });
      await click(name);
      return;
    }
    case "cottagesort": {
      const words = scene["words"] as { group: string; cottage: string; done: string };
      // "c0=h1,c1=h0": pick group 1, then tap cottage 2, and so on.
      for (const pair of correct.split(",")) {
        const [card, door] = pair.split("=").map((id) => Number(id.slice(1)) + 1);
        await click(`${words.group} ${String(card)}`);
        const house = new RegExp(`^${words.cottage} ${String(door)}(:|$)`);
        await click(house);
      }
      await click(words.done);
      return;
    }
    case "trickyrows": {
      const words = scene["words"] as { otter: string; beaver: string; same: string };
      await click(correct === "top" ? words.otter : correct === "bottom" ? words.beaver : words.same);
      return;
    }
    case "fireflyflash": {
      await click((scene["words"] as { look: string }).look);
      await click(correct);
      return;
    }
    case "dotsnap": {
      const words = scene["words"] as { snap: string; next: string };
      const cards = scene["cards"] as unknown[];
      const places = correct.split("-").map(Number);
      for (let place = 1; place <= cards.length; place++) {
        if (places.includes(place)) await click(words.snap);
        if (place < cards.length) await click(words.next);
      }
      await click(ui["done"]!);
      return;
    }
    case "touchonce": {
      const words = scene["words"] as { pond: string; done: string; tags: string };
      const critters = scene["critters"] as { target: boolean }[];
      const pond = screen.getByRole("group", { name: words.pond });
      const buttons = within(pond).getAllByRole("button");
      for (const [i, critter] of critters.entries()) if (critter.target) await user.click(buttons[i]!);
      await click(words.done);
      await user.click(
        within(screen.getByRole("group", { name: words.tags })).getByRole("button", { name: correct }),
      );
      await click(ui["go"]!);
      return;
    }
    case "teenwrite": {
      const words = scene["words"] as { box: string };
      // Draw each model digit with the pencil keys, the ten in the left box.
      for (const [box, digit] of [1, (scene["number"] as number) % 10].entries()) {
        const pad = screen.getByRole("application", { name: new RegExp(`^${words.box} ${String(box + 1)}\\.`) });
        for (const key of keysFor(DIGITS[digit]![0]!, [50, 80]).keys) fireEvent.keyDown(pad, { key });
      }
      await click(ui["go"]!);
      return;
    }
    case "hopchant": {
      const words = scene["words"] as Record<string, string>;
      const { mode, step, start, hops } = scene as { mode: string; step: number; start: number; hops: number };
      // Hop by hop: tap the landing pad (by its number, or by how far ahead it is) and/or its number.
      for (let n = start + step; n <= start + hops * step; n += step) {
        if (mode === "tap") await click(`${words["pad"]} ${String(n)}`);
        if (mode !== "tap") await click(`${words["ahead"]} ${String(step)}`);
        if (mode !== "tap") await click(`${words["number"]} ${String(n)}`);
      }
      return;
    }
    case "tensstairs": {
      const words = scene["words"] as Record<string, string>;
      const { mode, built, target } = scene as { mode: string; built: number; target: number };
      // Stair by stair: add it (and tap its number where the tier asks); the last two tiers then say they are done.
      for (let k = built + 1; k <= target / 10; k++) {
        await click(words["add"]!);
        if (mode !== "find") await click(`${words["number"]} ${String(k * 10)}`);
      }
      if (mode !== "chant") await click(words["done"]!);
      return;
    }
    case "numtrace": {
      const words = scene["words"] as Record<string, string>;
      // Write each digit along its model path, one box per digit.
      for (const [box, digit] of [...String(scene["number"])].entries())
        for (const stone of GLYPHS[Number(digit)]![0]!.flat()) {
          const where = (scene["boxes"] as number) > 1 ? `${words["box"]} ${String(box + 1)}, ` : "";
          const name = `${where}${words["row"]} ${String(Math.floor(stone / 3) + 1)}, ${words["column"]} ${String((stone % 3) + 1)}`;
          await click(new RegExp(`^${name}($|,)`));
        }
      await click(ui["go"]!);
      return;
    }
    case "tagbaskets": {
      const cards = scene["cards"] as { id: string; name: string }[];
      const baskets = scene["baskets"] as { owner: string }[];
      const words = scene["words"] as { empty: string };
      for (const [i, id] of correct.split(",").entries()) {
        await click(cards.find((c) => c.id === id)!.name);
        await click(`${baskets[i]!.owner}: ${words.empty}`);
      }
      await click(ui["go"]!);
      return;
    }
    case "partycups": {
      const words = scene["words"] as { table: string; tray: string; same: string; left: string; short: string; howLeft: string; howShort: string };
      const guests = scene["guests"] as { has: boolean }[];
      const seats = within(screen.getByRole("group", { name: words.table })).getAllByRole("button");
      const tray = screen.getByRole("group", { name: words.tray });
      let cups = scene["cups"] as number;
      for (const [i, guest] of guests.entries()) {
        if (guest.has || cups === 0) continue;
        await user.click(within(tray).getAllByRole("button")[0]!);
        await user.click(seats[i]!);
        cups--;
      }
      const [kind, number] = correct.split(":");
      const label = kind === "same" ? words.same : kind === "left" ? words.left : words.short;
      await click(new RegExp(`${label}$`));
      if (number !== undefined) await user.click(within(screen.getByRole("group", { name: kind === "left" ? words.howLeft : words.howShort })).getByRole("button", { name: number }));
      return;
    }
    case "bridge": {
      const words = scene["words"] as Record<"plank" | "spot" | "rock" | "mud" | "block" | "stick" | "test" | "tray", string>;
      const spots = scene["spots"] as { at: number; ground: "rock" | "mud" }[];
      const [planks = "", posts = ""] = correct.split("/");
      for (const length of planks.split("-")) {
        const name = words.plank.replace("%n", length);
        const free = within(screen.getByRole("group", { name: words.tray }))
          .getAllByRole("button", { name })
          .find((b) => !(b as HTMLButtonElement).disabled)!;
        await user.click(free);
      }
      // Sticks first: a tap offers the thin stick before the wide block.
      const wanted = posts.split("+").filter(Boolean).sort((a, b) => Number(b.endsWith("s")) - Number(a.endsWith("s")));
      for (const post of wanted) {
        const at = Number(post.slice(0, -1));
        const start = words.spot.replace("%g", words[spots.find((s) => s.at === at)!.ground]).replace("%n", String(at)).split("%s")[0]!;
        const target = `${start}${post.endsWith("s") ? words.stick : words.block}`;
        for (let tap = 0; tap < 3 && screen.queryByRole("button", { name: target }) === null; tap++) {
          await user.click(screen.getByRole("button", { name: (n) => n.startsWith(start) }));
        }
      }
      await click(words.test);
      return;
    }
    case "wontfit": {
      const words = scene["words"] as Record<"hole" | "turn" | "flip", string>;
      const start = scene["start"] as [number, number][];
      const [hole, key] = correct.split(":") as [string, string];
      // Find how many flips and turns make the shape the hole wants, then do them.
      const [flips, turns] = [0, 1]
        .flatMap((f) => [0, 1, 2, 3].map((t) => [f, t] as const))
        .find(([f, t]) => shapeKey(turned(f === 1 ? flipShape(start) : start, t)) === key)!;
      if (flips === 1) await click(words.flip);
      for (let i = 0; i < turns; i++) await click(words.turn);
      await click(words.hole.replace("%n", String(Number(hole) + 1)));
      return;
    }
    case "kitcheck": {
      const words = scene["words"] as { dial: string; send: string };
      const stop = (scene["dial"] as { id: string; label: string }[]).find((s) => s.id === correct)!;
      await user.click(within(screen.getByRole("group", { name: words.dial })).getByRole("button", { name: stop.label }));
      await click(words.send);
      return;
    }
    case "showhow": {
      const words = scene["words"] as { board: string; done: string; counted: string; yes: string; no: string };
      const pieces = scene["pieces"] as { target: boolean }[];
      const buttons = within(screen.getByRole("group", { name: words.board })).getAllByRole("button");
      for (const [i, piece] of pieces.entries()) if (piece.target) await user.click(buttons[i]!);
      await click(words.done);
      const [verdict, number] = correct.split(":");
      await click(`${words.counted} ${number!}`);
      await click(new RegExp(`${verdict === "yes" ? words.yes : words.no}$`));
      return;
    }
    case "saytray": {
      const words = scene["words"] as { add: string; done: string };
      // `correct` is one number or a range such as "1-6": play its smallest bag.
      for (let i = 0; i < Number(correct.split("-")[0]); i++) await click(words.add);
      await click(words.done);
      return;
    }
    case "evenup": {
      const sides = scene["sides"] as { who: string; name: string; pieces: unknown[] }[];
      const cards = scene["cards"] as { id: string; name: string }[];
      const words = scene["words"] as { piece: string; add: string; done: string };
      const me = sides.find((s) => s.who === "me")!;
      const other = sides.find((s) => s.who !== "me")!;
      const [word, counts] = correct.split(":") as [string, string];
      const extra = me.pieces.length - Number(counts.split(",")[0]);
      await click(cards.find((c) => c.id === word)!.name);
      for (let i = 0; i < Math.abs(extra); i++) {
        if (extra > 0) await click(`${me.name}: ${words.piece} 1`);
        else await click(scene["mode"] === "box" ? words.add : `${other.name}: ${words.piece} 1`);
      }
      await click(words.done);
      return;
    }
    case "towerframe": {
      const words = scene["words"] as { window: string; next: string; cards: string };
      const [lit, ...named] = correct.split("-").map(Number) as [number, ...number[]];
      // A tower that starts lit loses windows; an empty one gains them.
      const taps = scene["mode"] === "off" ? 10 - lit : lit;
      for (let i = 1; i <= taps; i++) await click(new RegExp(`^${words.window} ${i},`));
      await click(words.next);
      // With two blanks, the cards fill them in order.
      for (const n of scene["mode"] === "off" ? named : named.slice(0, 1))
        await user.click(within(screen.getByRole("group", { name: words.cards })).getByRole("button", { name: String(n) }));
      await click(ui["go"]!);
      return;
    }
    case "tunnelwagon": {
      const paints = scene["paints"] as { id: string; name: string }[];
      const words = scene["words"] as { paints: string };
      // The first wagon to paint is chosen; each paint moves on to the next one.
      for (const id of correct.split(","))
        await user.click(
          within(screen.getByRole("group", { name: words.paints })).getByRole("button", {
            name: paints.find((p) => p.id === id)!.name,
          }),
        );
      await click(ui["go"]!);
      return;
    }
    case "depottrain": {
      const [part, added] = correct.split(":") as [string, string];
      const shown = scene["shown"] as { name: string }[];
      const stock = scene["stock"] as { id: string; name: string; count: number }[];
      const words = scene["words"] as { car: string; depot: string };
      // Cover the colours to add with depot blocks, never using one more often than the depot holds it.
      const cover = (at: number, used: string[]): string[] | undefined => {
        if (at === added.length) return used;
        for (const block of stock) {
          if (!added.startsWith(block.id, at) || used.filter((u) => u === block.id).length >= block.count) continue;
          const found = cover(at + block.id.length, [...used, block.id]);
          if (found) return found;
        }
        return undefined;
      };
      await click(`${words.car} ${part}: ${shown[Number(part) - 1]!.name}`);
      for (const id of cover(0, [])!)
        await user.click(
          within(screen.getByRole("group", { name: words.depot })).getByRole("button", {
            name: stock.find((b) => b.id === id)!.name,
          }),
        );
      await click(ui["go"]!);
      return;
    }
    case "prints": {
      const trail = scene["trail"] as string[];
      const badges = scene["badges"] as { id: string; name: string }[];
      const words = scene["words"] as { print: string; badges: string; pad: string };
      const [badge, list] = correct.split(":") as [string, string];
      const numbers = list.split(",");
      await user.click(within(screen.getByRole("group", { name: words.badges })).getByRole("button", { name: badges.find((b) => b.id === badge)!.name }));
      const holes = trail.flatMap((n, i) => (n === "" ? [i] : []));
      for (const [k, i] of holes.entries()) {
        await click(new RegExp(`^${words.print} ${i + 1}:`));
        for (const digit of numbers[k]!) await user.click(within(screen.getByRole("group", { name: words.pad })).getByRole("button", { name: digit }));
      }
      await click(ui["go"]!);
      return;
    }
    case "stepdial": {
      const words = scene["words"] as { dial: string; rule: string; pad: string; print: string };
      const [step, last] = correct.split(":") as [string, string];
      const jump = `${Number(step) > 0 ? "+" : "−"}${Math.abs(Number(step))}`;
      await user.click(within(screen.getByRole("group", { name: words.dial })).getByRole("button", { name: `${words.rule} ${jump}` }));
      for (const digit of last) await user.click(within(screen.getByRole("group", { name: words.pad })).getByRole("button", { name: digit }));
      await click(words.print);
      return;
    }
    case "fibfinder": {
      const suspects = scene["suspects"] as { name: string }[];
      const words = scene["words"] as { suspects: string; wordPick: string; numberPick: string; sayMore: string; sayFewer: string };
      const [who, word, n] = correct.split(":") as [string, string, string];
      const group = (name: string) => within(screen.getByRole("group", { name }));
      await user.click(group(words.suspects).getByRole("button", { name: new RegExp(`${suspects[Number(who)]!.name}:`) }));
      if (scene["editWord"] === true)
        await user.click(group(words.wordPick).getByRole("button", { name: word === "more" ? words.sayMore : words.sayFewer }));
      await user.click(group(words.numberPick).getByRole("button", { name: n }));
      await click(ui["go"]!);
      return;
    }
    case "rowseven": {
      const rows = scene["rows"] as { name: string }[];
      const words = scene["words"] as { lift: string; numbers: string };
      const [lifts, said] = correct.slice(1).split("_") as [string, string];
      for (const [i, n] of lifts.split("-").map(Number).entries())
        for (let k = 0; k < n; k++) await click(`${words.lift} ${rows[i]!.name}`);
      if (said !== "x")
        await user.click(within(screen.getByRole("group", { name: words.numbers })).getByRole("button", { name: said }));
      await click(ui["go"]!);
      return;
    }
    case "factgarage": {
      const doors = scene["doors"] as { id: string; text: string }[];
      for (const id of correct.split(",")) await click(doors.find((d) => d.id === id)!.text);
      await click(ui["go"]!);
      return;
    }
    case "cluelineup": {
      const items = scene["items"] as { id: string; name: string }[];
      const words = scene["words"] as { cargo: string };
      for (const id of correct.split(","))
        await user.click(
          within(screen.getByRole("group", { name: words.cargo })).getByRole("button", {
            name: items.find((p) => p.id === id)!.name,
          }),
        );
      await click(ui["go"]!);
      return;
    }
    case "helperstick": {
      const things = scene["things"] as { id: string; name: string; place: string }[];
      const sticks = scene["sticks"] as { id: string; name: string }[];
      const words = scene["words"] as { answer: string; same: string; proof: string };
      const [which, color] = correct.split(":") as [string, string];
      const stick = sticks.find((s) => s.id === color)!.name;
      for (const t of things) {
        await click(`${t.name}, ${t.place}`);
        await click(stick);
      }
      await click(which === "same" ? words.same : `${words.answer}: ${things.find((t) => t.id === which)!.name}`);
      await click(`${words.proof}: ${stick}`);
      await click(ui["go"]!);
      return;
    }
    case "cubecount": {
      const words = scene["words"] as { tag: string };
      await click(`${words.tag} ${correct}`);
      await click(ui["go"]!);
      return;
    }
    case "cubepath": {
      const words = scene["words"] as { take: string; left: string; right: string; tag: string };
      const puzzle = scene as unknown as { start: number; board: number; first: number; drops: number[] };
      const placed: number[] = [];
      for (let i = 0; i < Number(correct); i++) {
        const from = landing(placed, puzzle);
        const to = puzzle.start + i * CUBE_STEPS;
        await click(words.take);
        for (let k = 0; k < Math.abs(from - to); k++) await click(from > to ? words.left : words.right);
        placed.push(to);
      }
      await click(`${words.tag} ${correct}`);
      await click(ui["go"]!);
      return;
    }
    case "bigunit": {
      const words = scene["words"] as Record<string, string>;
      const units = scene["units"] as { colour: string }[];
      const counts = correct.split("/").map(Number);
      const [a = 0, b = 0] = counts;
      const first = a > b ? units[0]! : units[1]!;
      await click(a === b ? words["same"]! : words[`name_${first.colour}`]!);
      for (const [i, unit] of units.entries()) {
        for (let n = 0; n < counts[i]!; n++) await click(words[`add_${unit.colour}`]!);
        for (let n = 0; n < counts[i]!; n++) await click(words[`more_${unit.colour}`]!);
      }
      await click(ui["go"]!);
      break;
    }
    case "balancesay": {
      const things = scene["things"] as { id: string; name: string }[];
      const phrases = scene["phrases"] as Record<string, string>;
      for (const sentence of correct.split("+")) {
        for (const [s, card] of sentence.split(".").entries()) {
          if (s === 0 && scene["pinned"] !== undefined) continue;
          await click(s === 1 ? phrases[card]! : things.find((t) => t.id === card)!.name);
        }
      }
      await click(ui["go"]!);
      break;
    }
    case "cubebalance": {
      const words = scene["words"] as Record<string, string>;
      const [pan, said] = correct.slice(1).split("s").map(Number);
      const start = scene["start"] as number;
      for (let i = start; i < pan!; i++) await click(words["add"]!);
      for (let i = start; i > pan!; i--) await click(words["remove"]!);
      await click(`${words["number"]!} ${String(said)}`);
      await click(ui["go"]!);
      break;
    }
    case "weighoff": {
      const things = scene["things"] as { name: string; weight: number }[];
      const words = scene["words"] as Record<string, string>;
      for (const t of things) for (let i = 0; i < t.weight; i++) await click(`${words["add"]!}: ${t.name}`);
      const verdict = correct.split("-")[1]!;
      if (things.length === 3) for (const i of verdict) await click(`${words["choose"]!}: ${things[Number(i)]!.name}`);
      else await click(verdict === "E" ? words["level"]! : `${words["down"]!}: ${things[verdict === "L" ? 0 : 1]!.name}`);
      await click(ui["go"]!);
      break;
    }
    case "mysteryparcel": {
      const things = scene["things"] as { id: string; name: string }[];
      for (const id of correct.split("+")) await click(things.find((t) => t.id === id)!.name);
      await click(ui["go"]!);
      break;
    }
    case "clipguess": {
      const words = scene["words"] as { flag: string; plant: string; layone: string; tag: string };
      await click(`${words.flag} ${correct}`);
      await click(`🚩 ${words.plant}`);
      for (let i = 0; i < Number(correct); i++) await click(words.layone);
      await click(`${words.tag} ${correct}`);
      await click(ui["go"]!);
      return;
    }
    case "mindgap": {
      const words = scene["words"] as { clip: string; left: string; right: string; add: string; remove: string; tag: string };
      let row = [...(scene["clips"] as number[])];
      const board = scene["board"] as number;
      for (let i = 1; i < row.length; i++) {
        const by = row[i - 1]! + CLIP_STEPS - row[i]!;
        if (by === 0) continue;
        await click(`${words.clip} ${String.fromCharCode(65 + i)}`);
        for (let k = 0; k < Math.abs(by); k++) await click(by < 0 ? words.left : words.right);
        row = slide(row, i, by, board);
      }
      for (let n = row.length; n < Number(correct); n++) await click(words.add);
      for (let n = row.length; n > Number(correct); n--) await click(words.remove);
      await click(`${words.tag} ${correct}`);
      await click(ui["go"]!);
      return;
    }
    case "willitfit": {
      const source = scene["source"] as { size: number };
      const places = scene["places"] as { name: string }[];
      const words = scene["words"] as { string: string; hold: string; fits: string; big: string };
      fireEvent.change(screen.getByRole("slider", { name: words.string }), { target: { value: String(source.size) } });
      await click(words.hold);
      for (const [i, p] of places.entries()) {
        await click(p.name);
        await click(`${p.name}: ${correct[i] === "y" ? words.fits : words.big}`);
      }
      await click(ui["go"]!);
      return;
    }
    case "pourshow": {
      const containers = scene["containers"] as { id: string; name: string }[];
      const words = scene["words"] as { choose: string };
      const [a, b, c] = containers.map((x) => x.name);
      for (const name of [a, b, b, c, a, c]) await click(name!);
      for (const id of correct.split(",")) await click(`${words.choose}: ${containers.find((x) => x.id === id)!.name}`);
      await click(ui["go"]!);
      return;
    }
    case "fibfact": {
      const words = scene["words"] as Record<"fact" | "fib", string>;
      for (const [i, value] of correct.split(",").entries()) await click(`${words[value as "fact" | "fib"]} ${i + 1}`);
      await click(ui["go"]!);
      return;
    }
    case "bottlestory": {
      const cards = scene["cards"] as { id: string; name: string }[];
      for (const id of correct.split(",")) await click(cards.find((c) => c.id === id)!.name);
      await click(ui["go"]!);
      return;
    }
    case "echo": {
      const pads = scene["pads"] as { id: string; name: string }[];
      const words = scene["words"] as { pads: string };
      for (const id of correct.split(","))
        await user.click(
          within(screen.getByRole("group", { name: words.pads })).getByRole("button", {
            name: pads.find((p) => p.id === id)!.name,
          }),
        );
      await click(ui["go"]!);
      return;
    }
    case "roadsort": {
      const pieces = scene["pieces"] as { id: string; form: RoadForm; stuff: "road" | "rope" }[];
      const words = scene["words"] as Record<"road" | "rope" | RoadBin, string>;
      for (const [i, p] of pieces.entries()) {
        await click(`${words[p.stuff]} ${i + 1}`);
        await click(words[ROAD_BINS[p.form]]);
      }
      await click(ui["go"]!);
      return;
    }
    case "pathbuild": {
      const words = scene["words"] as Record<PathForm, string>;
      for (const form of solvePath(scene["palette"] as PathForm[], scene as unknown as PathRequest)!) await click(words[form]);
      await click(ui["go"]!);
      return;
    }
    case "rulerbridge": {
      const words = scene["words"] as Record<string, string>;
      const times = async (n: number, plus: string, minus: string) => {
        for (let i = 0; i < Math.abs(n); i++) await click(words[n > 0 ? plus : minus]!);
      };
      let at = RULER_START;
      let pen = 0;
      for (const { ruler, from, to } of solveBridges(scene["posts"] as BridgePoint[], scene["pairs"] as [number, number][])) {
        await times((ruler.a - at.a) / TURN, "turnRight", "turnLeft");
        await times((ruler.x - at.x) / STEP, "right", "left");
        await times((ruler.y - at.y) / STEP, "down", "up");
        await times((from - pen) / STEP, "penOn", "penBack");
        await click(words["penDown"]!);
        await times((to - from) / STEP, "penOn", "penBack");
        await click(words["penUp"]!);
        at = ruler;
        pen = to;
      }
      await click(ui["go"]!);
      return;
    }
    case "stringtight": {
      const words = scene["words"] as Record<string, string>;
      const puzzle = scene as unknown as StringPuzzle & { pegs: (StringPuzzle["pegs"][number] & { name: string })[] };
      const end = endPeg(puzzle);
      if (puzzle.mode !== "pull") await click(`${words["tie"]!}: ${puzzle.pegs[end]!.name}`);
      // Pull back the way the string hangs, one step at a time.
      const n = across(puzzle.pegs[puzzle.from]!, puzzle.pegs[end]!);
      const back = -Math.sign(puzzle.slack);
      const x = n.x * back;
      const y = n.y * back;
      const way = Math.abs(y) >= Math.abs(x) ? (y > 0 ? "down" : "up") : x > 0 ? "right" : "left";
      for (let i = 0; i < Math.abs(puzzle.slack); i++) await click(`${words["pull"]!} ${words[way]!}`);
      await click(ui["go"]!);
      return;
    }
    case "pencopy": {
      const names = scene["names"] as Record<string, string>;
      for (const move of scene["moves"] as string[]) await click(names[move]!);
      await click(ui["go"]!);
      return;
    }
    case "spellshape": {
      const lang = scene["lang"] === "fr" ? "fr" : "en";
      const tiles = (scene["tiles"] as Record<"en" | "fr", string[]>)[lang];
      const names = scene["names"] as { id: string; word: string }[];
      const words = scene["words"] as { tile: string };
      // Which tiles, in order, write the name (a part that is also the start of another is backed out of).
      const spell = (rest: string, used: number[]): number[] | undefined => {
        if (rest === "") return used;
        for (const [i, t] of tiles.entries()) {
          if (used.includes(i) || !rest.startsWith(t)) continue;
          const found = spell(rest.slice(t.length), [...used, i]);
          if (found) return found;
        }
        return undefined;
      };
      for (const i of spell(names.find((n) => n.id === correct)!.word, [])!) await click(`${words.tile} ${i + 1}: ${tiles[i]!}`);
      await click(ui["go"]!);
      return;
    }
    case "shapecart": {
      const names = scene["names"] as Record<"flat" | "solid", { id: string; word: string }[]>;
      const words = scene["words"] as { flat: string; solid: string; kinds: string; names: string };
      for (const part of correct.split(",")) {
        const [group, id] = part.split(".") as ["flat" | "solid", string];
        await user.click(within(screen.getByRole("group", { name: words.kinds })).getByRole("button", { name: words[group] }));
        const word = names[group].find((n) => n.id === id)!.word;
        await user.click(within(screen.getByRole("group", { name: words.names })).getByRole("button", { name: word }));
      }
      await click(ui["go"]!);
      return;
    }
    case "tidehoops": {
      const shapes = scene["shapes"] as { id: string; label: string }[];
      const hoops = scene["hoops"] as { id: string; label: string }[];
      const words = scene["words"] as { hoop: string };
      for (const pair of correct.split(",")) {
        const [shapeId, hoopId] = pair.split("=") as [string, string];
        await click(shapes.find((s) => s.id === shapeId)!.label);
        await click(`${words.hoop} ${hoops.find((h) => h.id === hoopId)!.label}`);
      }
      await click(ui["go"]!);
      return;
    }
    case "trirepair": {
      const words = scene["words"] as { side: string; corner: string; pliers: string; done: string };
      const sides = scene["sides"] as string[];
      // Nail 1 takes its two neighbouring sides away with it (the last and the first).
      const pull = (scene["corners"] as unknown[]).length === 4;
      for (const [i, state] of sides.entries()) {
        if (state !== "ok" && !(pull && (i === 0 || i === sides.length - 1))) await click(`${words.side} ${i + 1}`);
      }
      if (pull) {
        await click(words.pliers);
        await click(`${words.corner} 1`);
      }
      await click(words.done);
      return;
    }
    case "splitter": {
      const words = scene["words"] as { dot: string; piece: string; done: string };
      const names = scene["names"] as { id: PieceName; name: string }[];
      const { outline, cuts } = splitPlan(scene["figure"] as FigureId, scene["flip"] as boolean);
      const dots = splitDots(outline);
      for (const cut of cuts) {
        for (const end of cut) await click(`${words.dot} ${dots.findIndex((d) => d[0] === end[0] && d[1] === end[1]) + 1}`);
      }
      for (const [i, piece] of splitPieces(outline, cuts).entries()) {
        await click(names.find((n) => n.id === splitName(piece, scene["blocks"] as boolean))!.name);
        await click(`${words.piece} ${i + 1}: ?`);
      }
      await click(words.done);
      return;
    }
    case "solidrain": {
      const words = scene["words"] as { place: string; grassName: string; drop: string };
      const showers = scene["showers"] as { target: string; items: { solid: string; name: string }[] }[];
      for (const { target, items } of showers) {
        const at = items.findIndex((i) => i.solid === target);
        await click(at < 0 ? words.grassName : `${words.place} ${at + 1}: ${items[at]!.name}`);
        await click(words.drop);
      }
      await click(ui["done"]!);
      return;
    }
    case "labelfix": {
      const items = scene["items"] as { name: string; solid: string; tag: string }[];
      const names = scene["names"] as Record<string, string>;
      const words = scene["words"] as { open: string };
      for (const { name, solid, tag } of items) {
        if (solid === tag) continue;
        await click(`${name}: ${names[tag]}`);
        await click(names[solid]!);
      }
      await click(words.open);
      return;
    }
    case "solidbag": {
      const words = scene["words"] as { spot: string; bag: string; take: string };
      const bags = scene["bags"] as { solid: string; feels: string[] }[];
      const names = scene["names"] as Record<string, string>;
      const at = bags.length > 1 ? bags.findIndex((b) => b.solid === correct) : 0;
      if (bags.length > 1) await click(`${words.bag} ${at + 1}`);
      for (let i = 0; i < bags[at]!.feels.length; i++) await click(`${words.spot} ${i + 1}`);
      if (bags.length > 1) await click(words.take);
      else {
        await click(names[correct]!);
        await click(ui["go"]!);
      }
      return;
    }
    case "turnfit": {
      const pieces = scene["pieces"] as { shape: string; turn: number; size: number }[];
      const words = scene["words"] as { patch: string; right: string; smaller: string; bigger: string };
      const [shape, turn, size] = correct.split(":");
      const at = pieces.findIndex((p) => p.shape === shape);
      const piece = pieces[at]!;
      await click(`${words.patch} ${at + 1}`);
      // Eight turns make a full circle, so turning right always reaches the wanted one.
      for (let i = 0; i < (Number(turn) - piece.turn + 8) % 8; i++) await click(words.right);
      const grow = Number(size) - piece.size;
      for (let i = 0; i < Math.abs(grow); i++) await click(grow > 0 ? words.bigger : words.smaller);
      await click(ui["go"]!);
      return;
    }
    case "tenstwin": {
      const words = scene["words"] as { cube: string; addRod: string; box: string; empty: string; key: string };
      const mode = scene["mode"] as string;
      const parts = correct.split("|");
      const type = async (values: string[]): Promise<void> => {
        for (const [k, value] of values.entries()) {
          await click(`${words.box} ${k + 1}: ${words.empty}`);
          for (const d of value) await click(`${words.key} ${d}`);
        }
      };
      if (mode === "swap") {
        const cubes = (scene["parts"] as number[]).reduce((sum, n) => sum + n, 0);
        for (let i = 1; i <= cubes; i++) await click(`${words.cube} ${i}`);
        await type(parts);
      } else {
        if (mode === "twin") await type(parts.slice(0, 3));
        for (let i = 0; i < Number(parts[parts.length - 1]) / 10; i++) await click(words.addRod);
      }
      await click(ui["go"]!);
      return;
    }
    case "growtiles": {
      const words = scene["words"] as { row: string; col: string; adds: string };
      for (const [x, y] of scene["target"] as [number, number][]) await click(`${words.row} ${y + 1}, ${words.col} ${x + 1}`);
      await click(`${words.adds} ${String(scene["add"])}`);
      await click(ui["go"]!);
      return;
    }
    case "tileorder": {
      const words = scene["words"] as { one: string; five: string; adds: string };
      const target = Number(scene["target"]);
      for (let i = 0; i < Math.floor(target / 5); i++) await click(words.five);
      for (let i = 0; i < target % 5; i++) await click(words.one);
      await click(`${words.adds} ${String(scene["add"])}`);
      await click(ui["go"]!);
      return;
    }
    case "frogpond": {
      const words = scene["words"] as { pad: string; jump: string };
      await click(`${scene["mode"] === "hop" ? words.jump : words.pad} ${correct}`);
      await click(ui["go"]!);
      return;
    }
    case "batcave": {
      const words = scene["words"] as { sendIn: string; sendOut: string; stone: string };
      if (scene["dark"] === true) await click(`${words.stone} ${correct}`);
      else {
        const now = Number(scene["now"]);
        const delta = (scene["mode"] === "gone" ? now + Number(correct) : Number(correct)) - now;
        for (let i = 0; i < Math.abs(delta); i++) await click(delta > 0 ? words.sendIn : words.sendOut);
      }
      await click(ui["go"]!);
      return;
    }
    case "fib": {
      const words = scene["words"] as { card: string; number: string };
      const [card, n] = correct.split(":").map(Number) as [number, number];
      await click(new RegExp(`^${words.card} ${card + 1}:`));
      await click(`${words.number} ${n}`);
      await click(ui["go"]!);
      return;
    }
    case "bridges": {
      const words = scene["words"] as { boat: string; check: string };
      const boats = scene["boats"] as { id: string; terms: number[] }[];
      for (const bridge of correct.split(","))
        for (const id of bridge.split("~"))
          await click(`${words.boat} ${boatText(boats.find((b) => b.id === id)!.terms)}`);
      await click(words.check);
      return;
    }
    case "harbourscale": {
      const words = scene["words"] as { add: string; release: string };
      const stock = scene["stock"] as number[];
      // Heaviest crates first: with 1, 2, 3 (without limit) or one each of 1..6 this reaches every gap the game deals.
      let need = Number(correct);
      for (const n of [...stock].reverse()) {
        while (need >= n) {
          await click(`${words.add} ${n}`);
          need -= n;
          if (scene["once"]) break;
        }
      }
      await click(words.release);
      return;
    }
    case "tipcall": {
      const words = scene["words"] as Record<"scale" | "left" | "level" | "right" | "go", string>;
      for (const [i, call] of correct.split(",").entries()) await click(`${words.scale} ${i + 1}: ${words[call as "left" | "level" | "right"]}`);
      await click(words.go);
      return;
    }
    case "shutter": {
      const words = scene["words"] as { add: string; open: string };
      for (let i = 0; i < Number(correct); i++) await click(words.add);
      await click(words.open);
      return;
    }
    case "tellflash": {
      const words = scene["words"] as { look: string; number: string; done: string };
      await click(words.look);
      for (const n of /^L(\d+)D(\d+)$/.exec(correct)!.slice(1)) await click(`${words.number} ${n}`);
      await click(words.done);
      return;
    }
    case "sealswim": {
      const cards = (scene["shelves"] as { cards: { id: string; name: string }[] }[]).flatMap((s) => s.cards);
      for (const id of correct.split(",")) await click(cards.find((c) => c.id === id)!.name);
      await click(ui["go"]!);
      return;
    }
    case "roborun": {
      const words = scene["words"] as { square: string };
      const [x, y] = runEnd(scene["start"] as [number, number], scene["heading"] as number, scene["cards"] as RunCard[]);
      await click(squareName(words.square, x, y));
      await click(ui["go"]!);
      return;
    }
    case "mapgap": {
      const words = scene["words"] as { walk: string };
      const route = scene["route"] as Card[];
      const gap = scene["gap"] as number;
      const map = { start: scene["start"] as [number, number], heading: scene["heading"] as number, chest: scene["chest"] as [number, number] };
      const card = (scene["cards"] as { id: Card; name: string }[]).find((c) => reaches(map, fill(route, gap, c.id)))!;
      await click(card.name);
      await click(words.walk);
      return;
    }
    case "notedrive": {
      const words = scene["words"] as { forward: string; left: string; right: string; give: string };
      const names = { F: words.forward, L: words.left, R: words.right };
      for (const move of solveNote(scene as unknown as Garden)!) await click(names[move]);
      await click(words.give);
      return;
    }
    case "teddystones": {
      const words = scene["words"] as { stone: string; left: string; right: string; next: string };
      const calls = scene["calls"] as StoneCall[];
      let [x, y] = scene["start"] as [number, number];
      for (const [i, moves] of stoneMoves(calls, scene["heading"] as number).entries()) {
        if (i > 0) await click(words.next);
        for (const m of moves) {
          if (typeof m !== "number") {
            await click(words[m]);
            continue;
          }
          x += STONE_STEP[m]![0];
          y += STONE_STEP[m]![1];
          await click(stoneName(words.stone, x, y));
        }
      }
      await click(ui["go"]!);
      return;
    }
    case "dancemaker": {
      const cards = scene["cards"] as { id: string; name: string }[];
      for (const id of correct.split(",")) await click(cards.find((c) => c.id === id)!.name);
      await click(ui["go"]!);
      return;
    }
    case "towercopy": {
      const bin = scene["bin"] as { id: string; name: string }[];
      const spots = scene["spots"] as string[];
      const words = scene["words"] as { bin: string };
      for (const [i, tower] of correct.split("/").entries()) {
        if (spots.length > 1) await click(spots[i]!);
        for (const id of tower) {
          await user.click(
            within(screen.getByRole("group", { name: words.bin })).getByRole("button", {
              name: bin.find((b) => b.id === id)!.name,
            }),
          );
        }
      }
      await click(ui["go"]!);
      return;
    }
    case "copyshelf": {
      const tray = scene["tray"] as { id: string; name: string }[];
      const places = scene["places"] as string[];
      const words = scene["words"] as { yours: string; tray: string; empty: string };
      const cells = Array.from(correct.replaceAll("/", ""));
      for (const [i, id] of cells.entries()) {
        if (id === ".") continue;
        await user.click(
          within(screen.getByRole("group", { name: words.tray })).getByRole("button", {
            name: tray.find((b) => b.id === id)!.name,
          }),
        );
        await user.click(
          within(screen.getByRole("group", { name: words.yours })).getByRole("button", {
            name: `${places[i]!}: ${words.empty}`,
          }),
        );
      }
      await click(ui["go"]!);
      return;
    }
    case "stage": {
      const toys = scene["toys"] as { id: string; name: string }[];
      const words = scene["words"] as { nearer: string; farther: string };
      const target = correct.split(",");
      const line = (scene["scenery"] as { id: string }[]).map((p) => p.id);
      const moving = target.flatMap((id) => toys.filter((t) => t.id === id));
      // Every toy walks on at the back, then comes forward to its place, front one first.
      for (const toy of moving) {
        await click(`${words.farther}: ${toy.name}`);
        line.push(toy.id);
      }
      for (const toy of moving) {
        for (let at = line.indexOf(toy.id); at > target.indexOf(toy.id); at--) {
          await click(`${words.nearer}: ${toy.name}`);
          [line[at - 1], line[at]] = [line[at]!, line[at - 1]!];
        }
      }
      await click(ui["go"]!);
      return;
    }
    case "balldrop": {
      const stations = scene["stations"] as { spots: { id: string; name: string }[] }[];
      const words = scene["words"] as { room: string };
      const spots = stations.flatMap((s) => s.spots);
      const picks = correct.split("+");
      for (const id of picks)
        await user.click(within(screen.getByRole("group", { name: words.room })).getByRole("button", { name: spots.find((s) => s.id === id)!.name }));
      if (picks.length > 1) await click(ui["go"]!);
      return;
    }
    case "wordbaskets": {
      const toys = scene["toys"] as { id: string; name: string }[];
      const bins = scene["bins"] as { id: string; label: string }[];
      const words = scene["words"] as { tray: string; baskets: string; tag: string };
      for (const pair of correct.split(",")) {
        const [toyId, binId] = pair.split("=") as [string, string];
        const toy = toys.find((t) => t.id === toyId)!;
        await user.click(within(screen.getByRole("group", { name: words.tray })).getByRole("button", { name: `${words.tag} ${toy.name}` }));
        await user.click(within(screen.getByRole("group", { name: words.baskets })).getByRole("button", { name: bins.find((b) => b.id === binId)!.label }));
      }
      await click(ui["go"]!);
      return;
    }
    case "toyroom": {
      const toys = scene["toys"] as { id: string; name: string }[];
      const words = scene["words"] as { room: string };
      for (const id of correct.split(","))
        await user.click(
          within(screen.getByRole("group", { name: words.room })).getByRole("button", {
            name: toys.find((t) => t.id === id)!.name,
          }),
        );
      if ((scene["count"] as number) > 1) await click(ui["go"]!);
      return;
    }
    case "barrel": {
      const words = scene["words"] as Record<"barrel" | "number" | "left" | "first" | "then" | "roll" | "rollMore", string>;
      const [x, y] = correct.split(":").map(Number) as [number, number];
      const tap = (label: string, n: number) =>
        user.click(within(screen.getByRole("group", { name: label })).getByRole("button", { name: `${words.number} ${n}` }));
      if (scene["hidden"] as boolean) {
        await click(words.roll);
        await tap(`${words.first}. ${words.left}`, x);
        await click(words.rollMore);
        await tap(`${words.then}. ${words.left}`, y);
      } else {
        for (let i = 1; i <= x; i++) await click(`${words.barrel} ${i}`);
        await tap(words.left, y);
      }
      await click(ui["go"]!);
      return;
    }
    case "bubbletrail": {
      const words = scene["words"] as { pond: string; bubble: string };
      for (const n of correct.split(">"))
        await user.click(within(screen.getByRole("group", { name: words.pond })).getByRole("button", { name: `${words.bubble} ${n}` }));
      await click(ui["go"]!);
      return;
    }
    case "nextdoor": {
      const words = scene["words"] as Record<"path" | "plate" | "house" | "left" | "middle" | "right" | "empty", string>;
      const places = [words.left, words.middle, words.right];
      const houses = [0, 1, 2].filter((i) => i !== scene["given"]);
      for (const [i, n] of correct.split(">").entries()) {
        await user.click(within(screen.getByRole("group", { name: words.path })).getByRole("button", { name: `${words.plate} ${n}` }));
        await click(`${words.house}, ${places[houses[i]!]!}: ${words.empty}`);
      }
      await click(ui["go"]!);
      return;
    }
    case "marblebag": {
      const words = scene["words"] as Record<"bag" | "number" | "open", string>;
      for (let i = 0; i < (scene["out"] as number); i++) await click(words.bag);
      await click(`${words.number} ${correct}`);
      await click(words.open);
      return;
    }
    case "leafducks": {
      const words = scene["words"] as { stone: string };
      for (const n of correct.split(">")) await click(`${words.stone} ${n}`);
      await click(ui["go"]!);
      return;
    }
    case "cardgap": {
      const words = scene["words"] as { gap: string; number: string };
      const cards = scene["cards"] as number[];
      let before = 0; // cards already on the line to the left of the lost one
      for (const n of correct.split("-").map(Number)) {
        if (cards.includes(n)) {
          before++;
          continue;
        }
        await click(`${words.gap} ${String(scene["ends"] === true ? before + 1 : before)}`);
        await click(`${words.number} ${String(n)}`);
      }
      await click(ui["go"]!);
      return;
    }
    case "racejudge": {
      const words = scene["words"] as Record<"place" | "front" | "behind" | "empty" | "ribbon" | "number", string>;
      const cards = scene["cards"] as Record<string, string>;
      const race = scene as unknown as Race;
      for (const [i, slot] of race.slots.entries()) {
        const card = answerFor(race, slot);
        await click(`${String(i + 1)}. ${words[slot.ask]} ${slot.marker} ${race.swimmers[slot.at]!.animal}: ${words.empty}`);
        await click(`${card.startsWith("n") ? words.number : words.ribbon} ${cards[card]!}`);
      }
      await click(ui["done"]!);
      return;
    }
    case "ducksigns": {
      const words = scene["words"] as Parameters<typeof photoName>[3];
      const signs = scene["signs"] as Record<"place" | "amount" | "none", string>;
      const rule = { count: scene["count"] as number, place: scene["place"] as number, many: scene["many"] as number };
      for (const [i, photo] of (scene["photos"] as DuckPhoto[]).entries()) {
        await click(photoName(i, photo, rule.count, words));
        await click(signs[signFor(photo, rule)]);
      }
      await click(ui["done"]!);
      return;
    }
    case "paintboats": {
      const words = scene["words"] as Record<"boat" | "redPot" | "bluePot", string>;
      const jobs = scene["jobs"] as { paint: "red" | "blue"; kind: "place" | "last" | "amount"; n: number }[];
      const cards = scene["cards"] as string[];
      const count = scene["count"] as number;
      const screen = (spot: number): number => (scene["flag"] === "left" ? spot : count + 1 - spot);
      const taken = new Set(jobs.filter((j) => j.kind !== "amount").map((j) => screen(j.n)));
      for (const [i, job] of jobs.entries()) {
        if (jobs.length > 1) await click(`${job.paint === "red" ? words.redPot : words.bluePot}: ${cards[i]!}`);
        const free = Array.from({ length: count }, (_, k) => k + 1).filter((b) => !taken.has(b));
        for (const boat of job.kind === "amount" ? free.slice(0, job.n) : [screen(job.n)]) await click(`${words.boat} ${String(boat)}`);
      }
      await click(ui["done"]!);
      return;
    }
    case "signfix": {
      const words = scene["words"] as Record<"sign" | "digit" | "flip" | "turn" | "swap", string>;
      const signs = scene["signs"] as BeaverSign[];
      for (const [i, sign] of signs.entries()) {
        const name = `${words.sign} ${String(i + 1)}`;
        let digits = sign.digits;
        if (digits.map((p) => p.d).join("") !== String(sign.value)) {
          await click(`${name}: ${words.swap}`);
          digits = [...digits].reverse();
        }
        if (digits.some((p) => p.v)) await click(`${name}: ${words.turn}`);
        for (const [k, p] of digits.entries()) if (p.h) await click(`${name}, ${words.digit} ${String(k + 1)}: ${words.flip}`);
      }
      await click(ui["go"]!);
      return;
    }
    case "twohands": {
      const words = scene["words"] as Record<"left" | "right" | "finger" | "more" | "less" | "keep", string>;
      const whole = scene["whole"] as number;
      const mittens = scene["look"] === "mittens";
      const ways: [number, number][] = [];
      for (let left = 0; left <= 5; left++) {
        const right = whole - left;
        if (right >= 0 && right <= 5 && ((scene["ordered"] as boolean) || left <= right)) ways.push([left, right]);
      }
      const at = [0, 0];
      for (const way of ways.slice(0, scene["want"] as number)) {
        for (const [hand, name] of [words.left, words.right].entries()) {
          const to = way[hand]!;
          while (at[hand]! < to) {
            at[hand]! += 1;
            await click(mittens ? `${name}: ${words.more}` : `${name}: ${words.finger} ${String(at[hand])}`);
          }
          while (at[hand]! > to) {
            await click(mittens ? `${name}: ${words.less}` : `${name}: ${words.finger} ${String(at[hand])}`);
            at[hand]! -= 1;
          }
        }
        await click(words.keep);
      }
      await click(ui["go"]!);
      return;
    }
    case "turtleraft": {
      const words = scene["words"] as Record<"pad" | "turtle" | "turtles" | "climb", string>;
      const whole = scene["whole"] as number;
      const cards = scene["cards"] as number[];
      const used = new Set<number>();
      const done = new Set<number>();
      const tapPad = (i: number) => click(`${words.pad} ${String(i + 1)}: ${String(cards[i])} ${cards[i] === 1 ? words.turtle : words.turtles}`);
      for (let i = 0; i < cards.length && done.size < (scene["want"] as number); i++) {
        const way = Math.min(cards[i]!, whole - cards[i]!);
        const j = cards.findIndex((b, k) => k !== i && !used.has(k) && cards[i]! + b === whole);
        if (used.has(i) || done.has(way) || j < 0) continue;
        used.add(i).add(j);
        done.add(way);
        await tapPad(i);
        await tapPad(j);
        await click(words.climb);
      }
      await click(ui["go"]!);
      return;
    }
    case "splitstick": {
      const words = scene["words"] as Record<"otter" | "beaver" | "left" | "right" | "keep", string>;
      const whole = scene["whole"] as number;
      let at = scene["start"] as number;
      for (let part = 1; part <= (scene["want"] as number); part++) {
        for (; at < part; at++) await click(words.right);
        for (; at > part; at--) await click(words.left);
        if (!(scene["hidden"] as boolean)) await click(`${words.otter} ${String(part)}`);
        await click(`${words.beaver} ${String(whole - part)}`);
        await click(words.keep);
      }
      await click(ui["go"]!);
      return;
    }
    case "crocmouth": {
      const words = scene["words"] as { row: string; openLeft: string; openRight: string; shut: string; put: string };
      const rows = scene["rows"] as { slots: number[]; mouths: string[]; cards: number[] }[];
      const mouthOf = (a: number, b: number) => (a === b ? "shut" : a > b ? "left" : "right");
      const names = { left: words.openLeft, right: words.openRight, shut: words.shut };
      for (const [i, row] of rows.entries()) {
        const name = `${words.row} ${String(i + 1)}`;
        if (row.cards.length === 0) {
          await click(`${name}, ${names[mouthOf(row.slots[0]!, row.slots[1]!)]}`);
          continue;
        }
        const at = (j: number, card: number) => (row.slots[j] === -1 ? card : row.slots[j]!);
        const card = row.cards.find((c) => row.mouths.every((m, j) => m === mouthOf(at(j, c), at(j + 1, c))));
        await click(`${name}, ${words.put} ${String(card)}`);
      }
      await click(ui["go"]!);
      return;
    }
    case "beatfish": {
      const words = scene["words"] as { fish: string };
      const top = Math.max(...(scene["rivals"] as number[]));
      for (const n of scene["fish"] as number[]) if (n > top) await click(`${words.fish} ${String(n)}`);
      await click(ui["go"]!);
      return;
    }
    case "crownfix": {
      const words = scene["words"] as { pair: string; left: string; rightFrog: string; crowned: string };
      const pairs = scene["pairs"] as { a: number; b: number; crown: "a" | "b" | "none" }[];
      for (const [i, p] of pairs.entries()) {
        const owner = p.a === p.b ? "none" : p.a > p.b === (scene["goal"] === "big") ? "a" : "b";
        if (owner === p.crown) continue;
        // Twins: tap the crowned frog to take the crown off. Otherwise tap the frog that should wear it.
        const side = owner === "none" ? (p.crown as "a" | "b") : owner;
        const label = `${words.pair} ${String(i + 1)}, ${side === "a" ? words.left : words.rightFrog}: ${String(p[side])}`;
        await click(owner === "none" ? `${label}, ${words.crowned}` : label);
      }
      await click(ui["go"]!);
      return;
    }
    case "trackfix": {
      const words = scene["words"] as { tile: string; number: string };
      const tiles = [...(scene["tiles"] as number[])];
      const sorted = tiles.filter((t) => t >= 0).sort((a, b) => a - b);
      let next = 0;
      for (let i = 0; i < tiles.length; i++) {
        if (tiles[i]! < 0) continue;
        const want = sorted[next++]!;
        const have = tiles[i]!;
        if (have === want) continue;
        await click(`${words.tile} ${String(have)}`);
        await click(`${words.tile} ${String(want)}`);
        tiles[tiles.indexOf(want)] = have;
        tiles[i] = want;
      }
      const lost = sorted.findIndex((t, i) => i > 0 && t - sorted[i - 1]! === 2);
      await click(`${words.number} ${String(sorted[lost]! - 1)}`);
      await click(ui["go"]!);
      return;
    }
    case "cardline": {
      const words = scene["words"] as { card: string; stone: string; make: string };
      const cards = scene["cards"] as number[];
      const line = correct.split("-").map(Number);
      for (const [i, n] of line.entries()) {
        if (!cards.includes(n)) continue;
        await click(`${words.card} ${String(n)}`);
        await click(`${words.stone} ${String(i + 1)}`);
      }
      for (const [i, n] of line.entries()) {
        if (cards.includes(n)) continue;
        await click(`${words.stone} ${String(i + 1)}`);
        await click(`${words.make} ${String(n)}`);
      }
      await click(ui["go"]!);
      return;
    }
    case "rocket": {
      const words = scene["words"] as { next: string; launch: string; number: string };
      const [said, taps] = correct.split(">");
      for (let i = 1; i <= Number(taps); i++) {
        await click(words.next);
        if (i === scene["checkAt"]) await click(`${words.number} ${said!}`);
      }
      await click(words.launch);
      return;
    }
    case "teentrain": {
      const words = scene["words"] as { counter: string; move: string; plate: string };
      const gap = 10 - Number(scene["a"]);
      // Move cargo until the front carriage is full (the back counters shift up, so the first one is always counter 1), then pick the plate.
      for (let i = 0; i < gap; i++) await click(scene["mode"] === "closed" ? words.move : `${words.counter} 1`);
      await click(`${words.plate} ${correct}`);
      return;
    }
    case "dealout": {
      const words = scene["words"] as { done: string; each: string };
      const friends = scene["friends"] as { give: string; take: string }[];
      const start = scene["plates"] as number[];
      const target = Number(correct);
      // Take the extras back first, so the pile holds every piece the short plates still need; then deal, say done, pick the number.
      for (const [i, f] of friends.entries()) for (let k = start[i]!; k > target; k--) await click(f.take);
      for (const [i, f] of friends.entries()) for (let k = start[i]!; k < target; k++) await click(f.give);
      await click(words.done);
      await click(`${words.each} ${correct}`);
      return;
    }
    case "partybags": {
      const words = scene["words"] as { put: string; done: string };
      for (const [i, n] of correct.split("-").entries()) for (let k = 0; k < Number(n); k++) await click(`${words.put} ${String(i + 1)}`);
      await click(words.done);
      return;
    }
    case "fairstamp": {
      const words = scene["words"] as { fair: string; notFair: string; check: string; card: string };
      for (const [i, pair] of correct.split(",").entries()) {
        const fair = pair.split("=")[1] === "fair";
        await click(`${words.card} ${String(i + 1)}: ${fair ? words.fair : words.notFair}`);
      }
      await click(words.check);
      return;
    }
    case "bridgehop": {
      const words = scene["words"] as { stone: string };
      for (const n of correct.split(">")) await click(`${words.stone} ${n}`);
      await click(ui["go"]!);
      return;
    }
    case "frogback": {
      const words = scene["words"] as { pad: string };
      for (const n of correct.split(">")) await click(`${words.pad} ${n}`);
      await click(ui["go"]!);
      return;
    }
    case "onestone": {
      const words = scene["words"] as Record<"add" | "take" | "plate", string>;
      const [move, n] = correct.split(">");
      if (move !== "leave") await click(move === "add" ? words.add : words.take);
      if ((scene["plates"] as number[]).length > 0) await click(`${words.plate} ${n!}`);
      await click(ui["go"]!);
      return;
    }
    case "coinfree": {
      const words = scene["words"] as { basketSay: string; grassSay: string };
      for (const where of correct.split(",")) await click(where === "pay" ? words.basketSay : words.grassSay);
      await click(ui["go"]!);
      return;
    }
    case "shopkeeper": {
      const customers = scene["customers"] as { wants: string[] }[];
      const toys = scene["toys"] as { kind: string; name: string }[];
      const words = scene["words"] as { shelf: string; bye: string };
      for (const [i, n] of correct.split(".").map(Number).entries()) {
        for (const kind of customers[i]!.wants.slice(0, n))
          await user.click(within(screen.getByRole("group", { name: words.shelf })).getByRole("button", { name: toys.find((t) => t.kind === kind)!.name }));
        await click(words.bye);
      }
      return;
    }
    case "namemoney": {
      const pieces = scene["pieces"] as { kind: string; value: number }[];
      const names = scene["names"] as { id: string; text: string }[];
      const words = scene["words"] as { table: string; box: string; coinPiece: string; notePiece: string };
      for (const [at, id] of correct.split(".").entries()) {
        const piece = pieces[at]!;
        const text = names.find((n) => n.id === id)!.text;
        await user.click(within(screen.getByRole("group", { name: words.box })).getByRole("button", { name: text }));
        const spot = `${piece.kind === "coin" ? words.coinPiece : words.notePiece} ${piece.value}`;
        await user.click(within(screen.getByRole("group", { name: words.table })).getByRole("button", { name: spot }));
      }
      await click(ui["go"]!);
      return;
    }
    case "coinshelf": {
      const items = scene["items"] as { id: string; money: { kind: string; value: number }[] }[];
      const words = scene["words"] as { trays: string; tray: string; shelf: string; coinPiece: string; notePiece: string };
      for (const part of correct.split(",")) {
        const [id, shelf] = part.split("=s");
        const at = items.findIndex((i) => i.id === id);
        const money = items[at]!.money.map((m) => `${m.kind === "coin" ? words.coinPiece : words.notePiece} ${m.value}`).join(", ");
        await user.click(within(screen.getByRole("group", { name: words.trays })).getByRole("button", { name: `${words.tray} ${at + 1}: ${money}` }));
        await user.click(screen.getByRole("button", { name: `${words.shelf} ${shelf}` }));
      }
      await click(ui["go"]!);
      return;
    }
    case "coinswap": {
      const shelf = scene["shelf"] as { kind: string; value: number }[];
      const words = scene["words"] as { shelf: string; coinPiece: string; notePiece: string };
      const piece = shelf.find((m) => String(m.value) === correct)!;
      const name = `${piece.kind === "coin" ? words.coinPiece : words.notePiece} ${piece.value}`;
      await user.click(within(screen.getByRole("group", { name: words.shelf })).getByRole("button", { name }));
      await click(ui["go"]!);
      return;
    }
    case "coinrace": {
      const words = scene["words"] as { digit: string; hop: string };
      for (const number of correct.split("_")) {
        for (const d of number) await click(`${words.digit} ${d}`);
        await click(words.hop);
      }
      await click(ui["go"]!);
      return;
    }
    case "coinbelt": {
      const pieces = scene["pieces"] as { id: string; kind: string; value: number }[];
      const words = scene["words"] as { belt: string; coinPiece: string; notePiece: string };
      for (const id of correct.split(".")) {
        const piece = pieces.find((p) => p.id === id)!;
        const name = `${piece.kind === "coin" ? words.coinPiece : words.notePiece} ${piece.value}`;
        await user.click(within(screen.getByRole("group", { name: words.belt })).getByRole("button", { name }));
      }
      await click(ui["go"]!);
      return;
    }
    case "coinpairs": {
      const coins = scene["coins"] as { id: string }[];
      const tags = scene["tags"] as { id: string }[];
      const words = scene["words"] as { moneyRow: string; toyRow: string; same: string };
      const card = async (row: string, at: number) => user.click(within(screen.getByRole("group", { name: row })).getAllByRole("button")[at]!);
      for (const id of correct.split("+")) {
        await card(words.moneyRow, coins.findIndex((m) => m.id === id));
        await card(words.toyRow, tags.findIndex((m) => m.id === id));
        await click(words.same);
      }
      return;
    }
    case "coinshop": {
      const purse = scene["purse"] as { id: string }[];
      const words = scene["words"] as { purse: string; give: string };
      for (const id of correct.split(".")) {
        const box = screen.getByRole("group", { name: words.purse });
        await user.click(within(box).getAllByRole("button", { hidden: true })[purse.findIndex((m) => m.id === id)]!);
        await click(words.give);
      }
      return;
    }
    case "gobbler": {
      const pieces = scene["pieces"] as { kind: string }[];
      const words = scene["words"] as Record<string, string>;
      const used = new Set<number>();
      for (const kind of correct.split("+")) {
        const i = pieces.findIndex((p, k) => p.kind === kind && !used.has(k));
        used.add(i);
        await click(`${words[kind]} (${i + 1})`);
      }
      return;
    }
    case "sorterbox": {
      const toys = scene["toys"] as { kind: string }[];
      const words = scene["words"] as Record<string, string>;
      for (const [i, hole] of correct.split(".").entries()) {
        await click(`${words["toy"]} ${i + 1}: ${words[`d.${toys[i]!.kind}`]}`);
        await click(`${words["lid"]} ${words[`hole.${hole}`]}`);
      }
      return;
    }
    case "marchgate": {
      const words = scene["words"] as Record<string, string>;
      for (const way of correct.split(".")) await click(way === "back" ? words["back"]! : words[`gate.${way}`]!);
      return;
    }
    case "shaperopes": {
      const words = scene["words"] as Record<string, string>;
      type End = { id: string; kind: string; colour: number };
      const boats = scene["boats"] as End[];
      const posts = scene["posts"] as End[];
      const name = (side: "boat" | "post", e: End, i: number): string => `${words[side]} ${i + 1}: ${words[`d.${e.kind}`]}, ${words[`c.${e.colour}`]}`;
      for (const [i, id] of correct.split(".").entries()) {
        const p = posts.findIndex((post) => post.id === id);
        await click(name("boat", boats[i]!, i));
        await click(name("post", posts[p]!, p));
      }
      return;
    }
    case "shapestones": {
      const words = scene["words"] as Record<string, string>;
      const sign = scene["sign"] as { kind: RopeKind };
      for (const s of stoneRoute(scene["stones"] as Stone[], sign.kind, scene["rows"] as number)) {
        await click(`${words["stone"]}, ${words["row"]} ${s.row + 1}, ${words["place"]} ${s.col + 1}: ${words[`d.${s.kind}`]}, ${words[`c.${s.colour}`]}`);
      }
      return;
    }
    case "hoops": {
      const words = scene["words"] as Record<string, string>;
      const shapes = scene["shapes"] as HoopShape[];
      const hoops = scene["hoops"] as { id: string; name: string }[];
      for (const [i, s] of shapes.entries()) {
        await click(`${words["shape"]} ${i + 1}`);
        await click(hoops.find((h) => h.id === homeOf(s, scene["overlap"] as boolean))!.name);
      }
      await click(words["done"]!);
      return;
    }
    case "ladybird": {
      const words = scene["words"] as Record<string, string>;
      const buttons = scene["buttons"] as { kind: string; label: string }[];
      for (const s of scene["stops"] as { kind: string }[]) await click(buttons.find((b) => b.kind === s.kind)!.label);
      await click(words["done"]!);
      return;
    }
    case "solidflip": {
      const words = scene["words"] as Record<string, string>;
      const deck = scene["deck"] as string[];
      for (const [i, p] of (scene["pics"] as { solid: string }[]).entries()) {
        await click(`${words["picture"]} ${i + 1}`);
        await click(`${words["name"]} ${deck.indexOf(p.solid) + 1}`);
        await click(words["yes"]!);
      }
      return;
    }
    case "toolpairs": {
      const words = scene["words"] as Record<string, string>;
      const names = scene["names"] as Record<string, string>;
      const tools = scene["tools"] as string[];
      const toolFor: Record<string, string> = { length: "ruler", weight: "scale", holds: "jug", heat: "thermometer" };
      for (const [i, job] of (scene["jobs"] as { attr: string }[]).entries()) {
        await click(`${words["job"]} ${i + 1}`);
        const t = tools.indexOf(toolFor[job.attr]!);
        const base = `${words["tool"]} ${t + 1}`;
        await click(scene["open"] ? `${base}, ${names[tools[t]!]}` : base);
        if (!scene["open"]) await click(words["yes"]!);
      }
      return;
    }
    case "flatpost": {
      const words = scene["words"] as Record<string, string>;
      for (const i of scene["items"] as { sort: string }[]) await click(words[i.sort === "flat" ? "letterbox" : "chest"]!);
      return;
    }
    case "streethunt": {
      const words = scene["words"] as Record<string, string>;
      for (const i of scene["items"] as { shape: string; name: string }[]) if (i.shape === scene["target"]) await click(i.name);
      await click(words["done"]!);
      return;
    }
    case "traceshape": {
      const words = scene["words"] as Record<string, string>;
      // The first pencil press draws the first part and lights two dots; each later press lights one more.
      for (let i = 1; i < (scene["parts"] as unknown[]).length; i++) await click(words["pencil"]!);
      await click((scene["cards"] as { id: string; label: string }[]).find((c) => c.id === correct)!.label);
      return;
    }
    case "slideramp": {
      const words = scene["words"] as Record<string, string>;
      const turns = scene["turns"] as RampTurn[];
      for (const [i, turn] of turns.entries()) {
        await click(words[truthOf(turn)]!);
        await click(words["go"]!);
        if (i < turns.length - 1) await click(words["next"]!);
      }
      return;
    }
    case "tilttray": {
      const words = scene["words"] as Record<string, string>;
      const names = scene["names"] as Record<string, string>;
      const items = scene["items"] as TrayThing[];
      for (const step of solveTray(items, scene["roll"] as number, scene["stay"] as number, scene["canTurn"] as boolean)) {
        const i = items.findIndex((t) => t.id === step.id);
        const t = items[i]!;
        const pose = t.pose === "any" ? "" : `, ${words[t.pose]}`;
        await click(`${words["add"]} ${i + 1}: ${names[trayThingKey(t)]}${pose}`);
        if (step.turn) await click(`${words["turn"]} ${i + 1}`);
      }
      await click(words["tilt"]!);
      return;
    }
    case "slidejoin": {
      const words = scene["words"] as Record<string, string>;
      const a = scene["a"] as Point[];
      const b = scene["b"] as Point[];
      if (scene["slide"]) {
        await click(new RegExp(words["together"]!));
        const names = scene["names"] as { id: string; label: string }[];
        await click(names.find((n) => n.id === correct)!.label);
        return;
      }
      const start = scene["turn"] as number;
      for (let more = 0; more < 4; more++) {
        const dock = docks(a, spin(b, 2 * (start + more))).find((d) => d.shape === correct);
        if (dock) {
          await click(words[`d${dock.dir}`]!);
          await click(words["done"]!);
          return;
        }
        await click(new RegExp(words["turn"]!));
      }
      return;
    }
    case "seaglass": {
      const words = scene["words"] as Record<string, string>;
      const pieces = scene["pieces"] as GlassPiece[];
      const [i, j] = pairs(pieces.length).find(([a, b]) => judgeGlass(scene["target"] as number[], pieces[a]!, pieces[b]!, scene["canTurn"] as boolean) === "fits")!;
      for (const k of [i, j]) await click(new RegExp(`^${words["piece"]} ${k + 1}:`));
      await click(ui["go"]!);
      return;
    }
    case "jigfill": {
      const words = scene["words"] as Record<string, string>;
      const pieces = scene["pieces"] as FillPiece[];
      for (const step of solveFill(scene["target"] as number[], pieces, scene["canTurn"] as boolean)!) {
        const p = pieces[step.piece]!;
        for (let turn = p.turn; turn !== step.turn; turn = (turn + 1) % TURNS[p.kind]) await click(`${words["turn"]} ${step.piece + 1}`);
        await click(pieceName(words, step.piece, p.kind, step.turn));
        // the top left grid square of a shape is always one of its own
        await click(`${words["spot"]}: ${words["column"]} ${step.x + 1}, ${words["row"]} ${step.y + 1}`);
      }
      return;
    }
    case "towerup": {
      const words = scene["words"] as Record<string, string>;
      const names = scene["names"] as Record<string, string>;
      const items = scene["items"] as TowerThing[];
      for (const step of solveTower(items, scene["floors"] as number, scene["canTurn"] as boolean)) {
        const i = items.findIndex((t) => t.id === step.id);
        const t = items[i]!;
        let pose = t.pose;
        for (let k = 0; k < step.turns; k++) {
          await click(`${words["turn"]} ${i + 1}`);
          pose = turnedPose(t.solid, pose);
        }
        await click(`${words["add"]} ${i + 1}: ${names[towerThingKey(t)]}${pose === "any" ? "" : `, ${words[pose]}`}`);
      }
      return;
    }
    case "solidpond": {
      const words = scene["words"] as Record<string, string>;
      const solids = scene["solids"] as { solid: string; look: string }[];
      const gone = new Set<number>();
      for (const name of scene["calls"] as string[]) {
        const i = solids.findIndex((s, k) => s.solid === name && !gone.has(k));
        gone.add(i);
        const t = solids[i]!;
        await click(`${words["solid"]} ${i + 1}, ${words[t.look === "plain" ? `plain_${t.solid}` : t.look]}`);
      }
      return;
    }
    case "nametags": {
      const words = scene["words"] as Record<string, string>;
      const names = scene["names"] as Record<string, string>;
      for (const [i, t] of (scene["things"] as { solid: string }[]).entries()) {
        await click(names[t.solid]!);
        await click(`${words["solid"]} ${i + 1}`);
      }
      await click(words["done"]!);
      return;
    }
    case "balloons": {
      const words = scene["words"] as Record<string, string>;
      const spots = scene["spots"] as { kind: string }[];
      for (const [i, s] of spots.entries()) if (s.kind === "corner") await click(`${words["balloon"]} ${i + 1}`);
      await click(words["done"]!);
      return;
    }
    case "pensticks": {
      const words = scene["words"] as Record<string, string>;
      const size = scene["size"] as number;
      const solution = scene["solution"] as number[];
      for (const post of [...solution, solution[0]!]) await click(`${words["post"]} ${"ABCDE"[post % size]}${Math.floor(post / size) + 1}`);
      await click(words["done"]!);
      return;
    }
    case "walksides": {
      const words = scene["words"] as Record<string, string>;
      const sides = (scene["points"] as unknown[]).length;
      for (let i = 0; i < sides; i++) await click(words[i === 0 ? "one" : "next"]!);
      await click(`${words["choose"]} ${correct}`);
      return;
    }
    case "oddshadow": {
      const words = scene["words"] as Record<string, string>;
      const walls = scene["walls"] as { shadows: { kind: string; colour: number }[] }[];
      for (const [w, id] of correct.split(".").entries()) {
        const i = Number(id.slice(1));
        const s = walls[w]!.shadows[i]!;
        await click(`${words["wall"]} ${w + 1}, ${words["shadow"]} ${i + 1}: ${words[`d.${s.kind}`]}, ${words[`c.${s.colour}`]}`);
      }
      return;
    }
    case "shapeposter": {
      const words = scene["words"] as Record<string, string>;
      const toys = scene["toys"] as { kind: string }[];
      const wonks = scene["wonks"] as number[];
      const knobs = scene["knobs"] as string[];
      const i = toys.findIndex((t) => t.kind === scene["shape"]);
      await click(`${words["toy"]} ${i + 1}: ${words[`d.${scene["shape"] as string}`]}`);
      // Stretch once, then one more turn for each picture: every pose looks new.
      await click(words["knob.long"]!);
      for (let frame = 0; frame < (scene["frames"] as number); frame++) {
        // A spoiled start is repaired: one press from five corners or a left lean, two from the other side.
        const wonk = knobs.includes("trap") ? wonks[frame] : undefined;
        for (let n = 0; n < (wonk === 1 ? 2 : wonk === -1 ? 1 : 0); n++) await click(words["knob.trap"]!);
        if (frame > 0) await click(words["knob.turn"]!);
        await click(words["stamp"]!);
      }
      return;
    }
    case "shapebingo": {
      const words = scene["words"] as Record<string, string>;
      const [stamps, names] = correct.split("|") as [string, string];
      const card = within(screen.getByRole("group", { name: words["card"] }));
      for (const call of stamps.split("/")) {
        for (const i of call.split("."))
          await user.click(card.getByRole("button", { name: new RegExp(`\\(${Number(i) + 1}\\)$`) }));
        await click(words["check"]!);
      }
      for (const kind of names.split(".")) await click(words[`n.${kind}`]!);
      return;
    }
    case "jarguess": {
      const pellets = scene["pellets"] as unknown[];
      const choices = scene["choices"] as { id: string; label: string }[];
      const words = scene["words"] as { look: string; lock: string; pellet: string };
      await click(`👀 ${words.look}`);
      await click(choices.find((c) => c.id === correct)!.label);
      await click(words.lock);
      for (let i = 1; i <= pellets.length; i++) await click(`${words.pellet} ${i}`);
      await click(ui["go"]!);
      return;
    }
    case "twinrockets": {
      const words = scene["words"] as { spot: string; ready: string; total: string };
      const [copied, total] = correct.split(":").map(Number) as [number, number];
      for (let i = 1; i <= copied; i++) await click(`${words.spot} ${i}`);
      await click(words.ready);
      await click(`${words.total} ${total}`);
      return;
    }
    case "fairtrucks": {
      const pairs = scene["pairs"] as [number, number][];
      const words = scene["words"] as { pair: string; count: string };
      const [a, b, said] = correct.split(":").map(Number) as [number, number, number];
      const at = pairs.findIndex(([x, y]) => x === a && y === b);
      await click(`${words.pair} ${at + 1}: ${a}, ${b}`);
      await click(`${words.count} ${said}`);
      return;
    }
    case "zoomflash": {
      const words = scene["words"] as { answer: string };
      for (const n of correct.split(",")) await click(`${words.answer} ${n}`);
      await click(ui["go"]!);
      return;
    }
    case "pitpairs": {
      const words = scene["words"] as { tyre: string };
      for (const n of correct.split(/[+/]/)) await click(`${words.tyre} ${n}`);
      return;
    }
    case "dicejump": {
      const words = scene["words"] as { on: string; back: string; land: string };
      const [dir, hops, land] = correct.split(":");
      for (let i = 0; i < Number(hops); i++) await click(dir === "on" ? words.on : words.back);
      await click(`${words.land} ${land}`);
      await click(ui["go"]!);
      return;
    }
    case "tenrally": {
      const words = scene["words"] as { start: string; card: string; flag: string };
      const [a, b] = scene["cards"] as [number, number];
      const start = scene["choose"] ? Math.max(a, b) : a;
      const other = start === a ? b : a;
      if (scene["choose"]) await click(`${words.start} ${start}`);
      await click(`${words.card} ${10 - start}`);
      await click(`${words.card} ${other - (10 - start)}`);
      await click(`${words.flag} ${a + b}`);
      await click(ui["go"]!);
      return;
    }
    case "tankframes": {
      const words = scene["words"] as { cell: string; pump: string; stay: string; all: string };
      const [a, b] = [scene["a"] as number, scene["b"] as number];
      const gap = 10 - a;
      if (scene["mode"] === "pump") await click(`${words.pump} ${gap}`);
      else for (let i = 1; i <= gap; i++) await click(`${words.cell} ${i}`);
      await click(`${words.stay} ${b - gap}`);
      await click(`${words.all} ${a + b}`);
      await click(ui["go"]!);
      return;
    }
    case "mirrordomino": {
      const words = scene["words"] as Record<string, string>;
      const given = scene["given"] as number;
      const double = scene["kind"] === "double";
      const picks: [string, number][] =
        scene["mode"] === "chain"
          ? double
            ? [[words["topWhole"]!, 2 * given], [words["bottomWhole"]!, 4 * given]]
            : [[words["bottomHalf"]!, given / 2], [words["topHalf"]!, given / 4]]
          : double
            ? [[words["mirror"]!, given], [words["whole"]!, 2 * given]]
            : [[words["left"]!, given / 2], [words["right"]!, given / 2]];
      for (const [label, n] of picks) await click(`${label} ${n}`);
      await click(ui["go"]!);
      return;
    }
    case "towerclimb": {
      const words = scene["words"] as Record<string, string>;
      const low = scene["low"] as number;
      const high = scene["high"] as number;
      await click(`${words["first"]!} ${10 - low}`);
      await click(`${words["second"]!} ${high - 10}`);
      await click(`${words["total"]!} ${high - low}`);
      await click(ui["go"]!);
      return;
    }
    case "leaps": {
      const words = scene["words"] as Record<string, string>;
      const a = scene["a"] as number;
      const b = scene["b"] as number;
      const sign = scene["sub"] ? -1 : 1;
      const way = scene["sub"] ? words["back"]! : words["forward"]!;
      const tens = Math.floor(b / 10) * 10;
      await click(`${words["big"]!} ${way}`);
      await click(`${words["big"]!} ${tens}`);
      await click(`${words["small"]!} ${way}`);
      await click(`${words["small"]!} ${b % 10}`);
      // The landing boxes fill in order and move on by themselves.
      for (const d of `${a + sign * tens}${a + sign * b}`) await click(`${words["digit"]!} ${d}`);
      await click(ui["go"]!);
      return;
    }
    case "hopsplit": {
      const words = scene["words"] as Record<string, string>;
      const a = scene["a"] as number;
      const b = scene["b"] as number;
      const ten = Math.floor(a / 10) * 10 + 10;
      // The boxes fill in order and move on by themselves: (big square,) hop 1, hop 2, where they end.
      const typed = `${scene["findTen"] ? String(ten) : ""}${ten - a}${b - (ten - a)}${a + b}`;
      for (const d of typed) await click(`${words["digit"]!} ${d}`);
      await click(ui["go"]!);
      return;
    }
    case "backhop": {
      const words = scene["words"] as Record<string, string>;
      const a = scene["a"] as number;
      const b = scene["b"] as number;
      const gap = a % 10;
      for (let i = 0; i < gap; i++) await click(`${words["more"]!} ${words["hop1"]!}`);
      for (let i = 0; i < b - gap; i++) await click(`${words["more"]!} ${words["hop2"]!}`);
      // The boxes fill in order and move on by themselves: (flag,) where the rabbit stops.
      const typed = `${scene["findTen"] ? String(a - gap) : ""}${a - b}`;
      for (const d of typed) await click(`${words["digit"]!} ${d}`);
      await click(ui["go"]!);
      return;
    }
    case "cratecrack": {
      const words = scene["words"] as Record<string, string>;
      const a = scene["a"] as number;
      const b = scene["b"] as number;
      const ones = a % 10;
      let typed = String(a - b);
      if (scene["mode"] === "numbers") {
        typed = `${ones}${b - ones}${typed}`;
      } else {
        for (let i = 1; i <= ones; i++) await click(`${words["loose"]!} ${i}`);
        await click(`${words["openCrate"]!} 1`);
        for (let i = 1; i <= b - ones; i++) await click(scene["mode"] === "see" ? `${words["inside"]!} ${i}` : words["more"]!);
      }
      for (const d of typed) await click(`${words["digit"]!} ${d}`);
      await click(ui["go"]!);
      return;
    }
    case "liftmove": {
      const words = scene["words"] as Record<string, string>;
      const move = (scene["after"] as number) - (scene["before"] as number);
      const shown = scene["shown"] as number;
      await click(new RegExp(`${words[move > 0 ? "up" : "down"]!.replace("#", String(Math.abs(move)))}$`));
      for (const d of String(scene["back"] ? shown - move : shown + move)) await click(`${words["floor"]!} ${d}`);
      await click(ui["go"]!);
      return;
    }
    case "gridcruise": {
      const words = scene["words"] as Record<string, string>;
      const rows = scene["rows"] as number;
      await click(words[rows === 1 ? "down" : "up"]!);
      for (const d of String((scene["start"] as number) + 10 * rows)) await click(`${words["number"]!} ${d}`);
      await click(ui["go"]!);
      return;
    }
    case "doublebays": {
      const words = scene["words"] as Record<string, string>;
      const bays = scene["bays"] as number[];
      for (const { a, b } of scene["cars"] as { a: number; b: number }[]) {
        const k = bays.find((n) => n === a || n === b)!;
        const missing = scene["ask"] === "missing";
        await click(`${words["car"]!} ${a} + ${missing ? `? = ${a + b}` : b}`);
        await click(words["bay"]!.replace("#", `${k} + ${k}`));
        await click(words[2 * k < a + b ? "oneMore" : "oneLess"]!);
        if (scene["ask"] === "steps") await click(`${words["doubleValue"]!} ${2 * k}`);
        await click(missing ? `${words["number"]!} ${b}` : `${words["total"]!} ${a + b}`);
      }
      await click(ui["go"]!);
      return;
    }
    case "neardetective": {
      const words = scene["words"] as Record<string, string>;
      const notes = scene["notes"] as { a: number; b: number; shown: number; double?: number; more?: boolean }[];
      const i = notes.findIndex((n) => n.a + n.b !== n.shown);
      const { a, b, shown, double, more } = notes[i]!;
      const clue = double === undefined ? "" : `, ${words[more ? "more" : "less"]!.replace("#", String(double))}`;
      await click(`${words["note"]!} ${i + 1}: ${a} + ${b} = ${shown}${clue}`);
      if (double === undefined) {
        await click(`${words["double"]!} ${Math.min(a, b)}`);
        await click(words["oneMore"]!);
      }
      await click(`${words["total"]!} ${a + b}`);
      await click(ui["go"]!);
      return;
    }
    case "undodoubler": {
      const words = scene["words"] as Record<string, string>;
      const machines = scene["machines"] as ("double" | "halve")[];
      let value = scene["out"] as number;
      for (let step = 0; step < machines.length; step++) {
        const back = machines[machines.length - 1 - step] === "double" ? "halve" : "double";
        value = back === "double" ? 2 * value : value / 2;
        const single = machines.length === 1;
        const lever = words[single ? "lever" : step === 0 ? "lever2" : "lever1"]!;
        const number = words[single ? "numberIn" : step === 0 ? "middle" : "start"]!;
        await click(`${lever}: ${words[back]!}`);
        await click(`${number} ${value}`);
      }
      await click(ui["go"]!);
      return;
    }
    case "foldflag": {
      const cols = scene["cols"] as number[];
      const words = scene["words"] as { right: string; fold: string; count: string };
      const [left, said] = correct.split(":").map(Number) as [number, number];
      for (let i = 0, stars = 0; stars < left; i++) {
        stars += cols[i]!;
        await click(words.right);
      }
      await click(words.fold);
      await click(`${words.count} ${said}`);
      return;
    }
    case "doublelanes": {
      const words = scene["words"] as { double: string; other: string; total: string };
      const values = correct.split(",").map(Number);
      for (const v of values) await click(v > 0 ? `👯 ${words.double}` : words.other);
      for (const v of values) if (v > 0) await click(`${words.total} ${v}`);
      await click(ui["go"]!);
      return;
    }
    case "scoop": {
      const words = scene["words"] as { pour: string; stop: string; lane: string; car: string; about: string };
      const target = scene["target"] as number;
      await click(words.pour);
      // Wait, as a child would watch, until the lane holds about enough cars, then stop the pour.
      const lane = screen.getByRole("group", { name: words.lane });
      await waitFor(() => expect(lane.children.length).toBeGreaterThanOrEqual(target), { timeout: 20_000, interval: 20 });
      await click(words.stop);
      const poured = lane.children.length;
      for (let i = 1; i <= poured; i++) await click(`${words.car} ${i}`);
      await click(`${words.about} ${target}`);
      return;
    }
    case "laundry": {
      const bins = (scene["phases"] as { bins: { id: string; label: string }[] }[]).flatMap((p) => p.bins);
      const words = scene["words"] as { point: string; roll: string };
      for (const pair of correct.split(",")) {
        const binId = pair.split("=")[1]!;
        await click(`${words.point} ${bins.find((b) => b.id === binId)!.label}`);
        await click(words.roll);
      }
      await click(ui["go"]!);
      return;
    }
    case "shoepairs": {
      const things = scene["things"] as { id: string; name: string }[];
      const words = scene["words"] as { shelf: string; number: string };
      const nameOf = (id: string): string => things.find((t) => t.id === id)!.name;
      // Two partners share a name: tap the first, then the one with that name that is not already held.
      const free = (name: string): HTMLElement =>
        within(screen.getByRole("group", { name: words.shelf }))
          .getAllByRole("button", { name })
          .find((b) => b.getAttribute("aria-pressed") !== "true")!;
      for (const part of correct.split(",")) {
        if (part.startsWith("n=")) await click(`${words.number} ${part.slice(2)}`);
        else for (const id of part.split("+")) await user.click(free(nameOf(id)));
      }
      await click(ui["go"]!);
      return;
    }
    case "graphgarden": {
      const rows = scene["rows"] as { id: string; name: string; rowName: string }[];
      const words = scene["words"] as { heap: string; square: string; answer: string };
      const rowOf = (id: string): (typeof rows)[number] => rows.find((r) => r.id === id)!;
      for (const part of correct.split(",")) {
        const [id, value] = part.split("=") as [string, string];
        if (id === "top") {
          for (const fruit of value.split("+"))
            await user.click(within(screen.getByRole("group", { name: words.answer })).getByRole("button", { name: rowOf(fruit).name }));
          continue;
        }
        const row = rowOf(id);
        for (let i = 1; i <= Number(value); i++) {
          await user.click(within(screen.getByRole("group", { name: words.heap })).getAllByRole("button", { name: row.name })[0]!);
          await click(`${row.rowName}, ${words.square} ${i}`);
        }
      }
      await click(ui["go"]!);
      return;
    }
    case "tidycart": {
      const crates = scene["crates"] as { id: string; name: string }[];
      const things = scene["things"] as { name: string; crate: string }[];
      const words = scene["words"] as { cart: string; put: string; count: string; shelf: string; tile: string; sign: string; question: string };
      const nameOf = (id: string): string => crates.find((c) => c.id === id)!.name;
      for (const thing of things) {
        // Several things share a name: sorted in cart order, the first one left with this name is this one.
        await user.click(within(screen.getByRole("group", { name: words.cart })).getAllByRole("button", { name: thing.name })[0]!);
        await click(`${words.put} ${nameOf(thing.crate)}`);
      }
      await click(words.count);
      for (const pair of correct.split(",")) {
        const [id, n] = pair.split("=") as [string, string];
        if (id === "top") {
          await user.click(within(screen.getByRole("group", { name: words.question })).getByRole("button", { name: nameOf(n) }));
          continue;
        }
        await user.click(within(screen.getByRole("group", { name: words.shelf })).getByRole("button", { name: `${words.tile} ${n}` }));
        await click(`${words.sign} ${nameOf(id)}`);
      }
      await click(ui["go"]!);
      return;
    }
    case "pens": {
      const pens = scene["pens"] as { id: string; many: string }[];
      const words = scene["words"] as { shelf: string; tile: string; sign: string; left: string };
      const line = correct.split(",").map((pair) => pair.split("=") as [string, string]);
      const manyOf = (id: string): string => pens.find((p) => p.id === id)!.many;
      for (const [id, n] of line) {
        await user.click(within(screen.getByRole("group", { name: words.shelf })).getByRole("button", { name: `${words.tile} ${n}` }));
        await click(`${words.sign} ${manyOf(id)}`);
      }
      const now = pens.map((p) => p.id);
      for (const [i, [id]] of line.entries()) {
        for (let at = now.indexOf(id); at > i; at--) {
          await click(`${words.left} ${manyOf(id)}`);
          [now[at - 1], now[at]] = [now[at]!, now[at - 1]!];
        }
      }
      await click(ui["go"]!);
      return;
    }
    case "signs": {
      const signs = scene["signs"] as { id: string; label: string }[];
      const words = scene["words"] as { shelf: string };
      for (const id of correct.split(","))
        await user.click(within(screen.getByRole("group", { name: words.shelf })).getByRole("button", { name: signs.find((s) => s.id === id)!.label }));
      await click(ui["go"]!);
      return;
    }
    case "gate": {
      const things = scene["things"] as { id: string; label: string }[];
      const cards = scene["cards"] as { id: string; label: string }[];
      const given = scene["given"] as string[];
      const words = scene["words"] as { shelf: string; test: string; cards: string };
      // Test every thing still on the shelf (tap it, then the gate), then pick the right rule card.
      for (const thing of things.filter((t) => !given.includes(t.id))) {
        await user.click(within(screen.getByRole("group", { name: words.shelf })).getByRole("button", { name: thing.label }));
        await click(words.test);
      }
      await user.click(within(screen.getByRole("group", { name: words.cards })).getByRole("button", { name: cards.find((c) => c.id === correct)!.label }));
      return;
    }
    case "toybins": {
      const items = scene["items"] as { id: string; label: string }[];
      const bins = scene["bins"] as { id: string; label: string }[];
      const words = scene["words"] as { pile: string; bin: string };
      for (const pair of correct.split(",")) {
        const [itemId, binId] = pair.split("=") as [string, string];
        const item = items.find((i) => i.id === itemId)!;
        const bin = bins.find((b) => b.id === binId)!;
        await user.click(
          within(screen.getByRole("group", { name: words.pile })).getByRole("button", { name: item.label }),
        );
        await click(`${words.bin} ${bin.label}`);
      }
      await click(ui["go"]!);
      return;
    }
    case "critters": {
      const critters = scene["critters"] as { id: string; name: string }[];
      const words = scene["words"] as { row: string };
      await user.click(
        within(screen.getByRole("group", { name: words.row })).getByRole("button", {
          name: critters.find((c) => c.id === correct)!.name,
        }),
      );
      return;
    }
    case "lantern": {
      const pads = scene["pads"] as { id: string; name: string }[];
      const words = scene["words"] as { pads: string };
      for (const id of correct.split(","))
        await user.click(within(screen.getByRole("group", { name: words.pads })).getByRole("button", { name: pads.find((p) => p.id === id)!.name }));
      await click(ui["go"]!);
      return;
    }
    case "rewind": {
      const pads = scene["pads"] as { id: string; name: string }[];
      const words = scene["words"] as { pads: string };
      // The first torn beat is selected; every placed pad moves the selection to the next empty one.
      for (const id of correct.split(","))
        await user.click(within(screen.getByRole("group", { name: words.pads })).getByRole("button", { name: pads.find((p) => p.id === id)!.name }));
      await click(ui["go"]!);
      return;
    }
    case "dub": {
      const pictures = scene["pictures"] as { id: string; name: string }[];
      const words = scene["words"] as { add: string };
      const { given } = scene["check"] as { given: string[] };
      // The first empty spot is selected; every placed picture moves the selection to the next empty one.
      for (const [i, id] of correct.split(".").entries())
        if (given[i] === "")
          await user.click(within(screen.getByRole("group", { name: words.add })).getByRole("button", { name: pictures.find((p) => p.id === id)!.name }));
      await click(ui["go"]!);
      return;
    }
    case "stamp": {
      const pictures = scene["pictures"] as { id: string; name: string }[];
      const words = scene["words"] as { add: string };
      for (const id of correct.split("."))
        await user.click(within(screen.getByRole("group", { name: words.add })).getByRole("button", { name: pictures.find((p) => p.id === id)!.name }));
      await click(ui["go"]!);
      return;
    }
    case "gift": {
      const sounds = scene["sounds"] as { id: string; name: string }[];
      const words = scene["words"] as { sounds: string; say: string };
      const [song, card] = correct.split("|") as [string, string];
      for (const [group, ids] of [[words.sounds, song], [words.say, card]] as const) {
        const pads = within(screen.getByRole("group", { name: group }));
        for (const id of ids.split("."))
          await user.click(pads.getByRole("button", { name: sounds.find((s) => s.id === id)!.name }));
      }
      await click(ui["go"]!);
      return;
    }
    case "blockparade": {
      const cols = scene["cols"] as { id: string; add: string }[];
      const words = scene["words"] as { next: string };
      const wagons = scene["wagons"] as unknown[];
      for (const col of cols) {
        const n = Number(new RegExp(`${col.id}(\\d+)`).exec(correct)![1]);
        for (let i = 0; i < n; i++) await click(col.add);
      }
      for (let i = 1; i < wagons.length; i++) await click(`${words.next} ▶`);
      await click(ui["go"]!);
      return;
    }
    case "orderfill": {
      const rows = scene["rows"] as { id: string; add: string }[];
      const crate = scene["crate"] as { id: string; pick: string }[];
      for (const part of correct.split("-")) {
        const [rowId, held] = part.split(":") as [string, string];
        const row = rows.find((r) => r.id === rowId)!;
        for (const [i, n] of held.split(".").map(Number).entries()) {
          if (n === 0) continue;
          await click(crate[i]!.pick);
          for (let k = 0; k < n; k++) await click(row.add);
        }
      }
      await click(ui["go"]!);
      return;
    }
    case "parade": {
      const animals = scene["animals"] as { id: string; name: string }[];
      const dances = scene["dances"] as { id: string; moves: { name: string }[] }[];
      const words = scene["words"] as { line: string };
      for (const [i, part] of correct.split("|").entries()) {
        const [added, danceId] = part.split(":") as [string, string];
        const line = within(screen.getByRole("group", { name: `${words.line} ${i + 1}` }));
        for (const id of added.split("."))
          await user.click(line.getByRole("button", { name: animals.find((a) => a.id === id)!.name }));
        const dance = dances.find((d) => d.id === danceId)!;
        await user.click(line.getByRole("button", { name: dance.moves.map((m) => m.name).join(", ") }));
      }
      await click(ui["go"]!);
      return;
    }
    case "lights": {
      const words = scene["words"] as { stage: string };
      const spots = within(screen.getByRole("group", { name: words.stage })).getAllByRole("button");
      for (const [i, c] of [...correct].entries()) if (c === "x") await user.click(spots[i]!);
      await click(ui["go"]!);
      return;
    }
    case "mend": {
      const start = scene["row"] as string[];
      const pads = scene["pads"] as { id: string; name: string }[];
      const words = scene["words"] as { beat: string; pads: string };
      const [unitIds, rowIds] = correct.split("|").map((part) => part.split(".")) as [string[], string[]];
      const pad = (id: string) =>
        within(screen.getByRole("group", { name: words.pads })).getByRole("button", { name: pads.find((p) => p.id === id)!.name });
      for (const [i, id] of rowIds.entries()) {
        if (start[i] === id) continue;
        await user.click(screen.getByRole("button", { name: new RegExp(`^${words.beat} ${i + 1}:`) }));
        await user.click(pad(id));
      }
      for (const id of unitIds) await user.click(pad(id));
      await click(ui["go"]!);
      return;
    }
    case "splice": {
      const pads = scene["pads"] as { id: string; name: string }[];
      const words = scene["words"] as { beat: string; pads: string; place: string; takeOut: string };
      const wanted = correct.split(".");
      const row = [...(scene["row"] as string[])];
      // The first beat that differs from the mended tune is where it was squeezed: put the missing beat in there or take the extra one out.
      let at = 0;
      while (at < row.length && at < wanted.length && row[at] === wanted[at]) at++;
      if (row.length < wanted.length) {
        const pad = pads.find((p) => p.id === wanted[at])!;
        await user.click(within(screen.getByRole("group", { name: words.pads })).getByRole("button", { name: pad.name }));
        await user.click(screen.getByRole("button", { name: `${words.place} ${at + 1}` }));
      } else {
        await user.click(screen.getByRole("button", { name: new RegExp(`^${words.beat} ${at + 1}:`) }));
        await user.click(screen.getByRole("button", { name: words.takeOut }));
      }
      await click(ui["go"]!);
      return;
    }
    case "couple": {
      const wagons = scene["wagons"] as string[];
      const depot = scene["depot"] as { id: string; name: string }[];
      const words = scene["words"] as { wagon: string; depot: string };
      const wanted = correct.split(",");
      for (const [i, id] of wanted.entries()) {
        if (wagons[i] === id) continue;
        await user.click(screen.getByRole("button", { name: new RegExp(`^${words.wagon} ${i + 1}:`) }));
        await user.click(
          within(screen.getByRole("group", { name: words.depot })).getByRole("button", {
            name: depot.find((c) => c.id === id)!.name,
          }),
        );
      }
      await click(ui["go"]!);
      return;
    }
    case "catch": {
      const items = scene["items"] as { id: string; label: string }[];
      const group = within(screen.getByRole("group", { name: ui["title"] }));
      for (const id of correct.split(",").filter(Boolean))
        await user.click(group.getAllByRole("button")[items.findIndex((i) => i.id === id)]!);
      await click(ui["done"]!);
      return;
    }
    default:
      throw new Error(`unknown game ${String(scene["game"])}`);
  }
}

/** Plays shard `shard` (0-based) of the world activities. */
export async function playWorlds(shard: number): Promise<void> {
  const worldActivities = await Promise.all(
    worldPaths
      .filter((_, i) => i % SHARDS === shard)
      .map(async (path) => ({
        id: path.split("/").at(-2)!,
        plugin: (await loaders[path]!()).default,
      })),
  );

  describe("world mini-games, played through the real scene", { timeout: 60_000 }, () => {
    if (shard === 0)
      it("finds the converted activities and every shard has a file", () => {
        expect(worldPaths.length).toBeGreaterThan(200);
        expect(Object.keys(import.meta.glob("./worlds*.test.tsx"))).toHaveLength(SHARDS);
      });

    itPlays(worldActivities);
  });
}

/** Plays one activity, for the finishing gate (scripts/finish). */
export async function playOnly(id: string): Promise<void> {
  const load = Object.entries(loaders).find(([path]) => path.endsWith(`/activities/${id}/index.ts`))?.[1];
  if (!load) throw new Error(`no activity ${id}`);
  const plugin = (await load()).default;
  describe("one mini-game, played through the real scene", { timeout: 60_000 }, () =>
    itPlays([{ id, plugin }]),
  );
}

function itPlays(worldActivities: { id: string; plugin: Plugin }[]): void {
  for (const lang of LANGS) {
    for (const { id, plugin } of worldActivities) {
      it(`${id} answers inside the scene (${lang})`, async () => {
        {
          const tiers = plugin.manifest.tiers as number[];
          for (const tier of [tiers[0]!, tiers.at(-1)!]) {
            for (let seed = 1; seed <= seedsUpTo(3); seed++) {
              const q = plugin.generateQuestion(tier, seed);
              const shown = plugin.toPresentation!(q, lang);
              if (shown.presentation.kind !== "choice")
                throw new Error(`${id}: expected a choice question`);
              const scene = shown.presentation.scene as unknown as Scene;
              // Ids are internal keys (some are the label tokens); only what the child can see is checked. The
              // answer ids that key `ui.reasonFor` (a JSON string, so `\"id\":`) are internal too; the reasons stay checked.
              const text = JSON.stringify(shown.presentation)
                .replace(/"id":"[^"]*"/g, "")
                .replace(/\\"[^"\\]*\\":/g, "");
              expect(text, `${id} t${tier} s${seed} ${lang}`).not.toMatch(
                /undefined|NaN|\[object|§|⟦|\bnull\b/,
              );
              const onAnswer = vi.fn();
              const { unmount } = render(
                <SceneView
                  scene={shown.presentation.scene!}
                  label="game"
                  outcome="pending"
                  reducedMotion
                  onAnswer={onAnswer}
                />,
              );
              try {
                await solve(scene, String(shown.correctAnswer));
              } catch (error) {
                throw new Error(
                  `${id} tier ${tier} seed ${seed} (${lang}, ${String(scene["game"])}): ${String(error).slice(0, 400)}`,
                  { cause: error },
                );
              }
              expect(onAnswer, `${id} t${tier} s${seed}`).toHaveBeenCalledTimes(1);
              const given = onAnswer.mock.calls[0]![0] as string;
              expect(
                plugin.validateAnswer(q, given).correct,
                `${id} t${tier} s${seed} ${lang}: sent "${given}", wanted "${String(shown.correctAnswer)}"`,
              ).toBe(true);
              unmount();
            }
          }
        }
      });
    }
  }
}
