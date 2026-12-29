// @vitest-environment jsdom
// Generic conformance for EVERY standalone game (spec 094), wherever its island is: protocol, determinism, safety under random play.
// A game written by the author agent has no hand-written test, so this is what proves it behaves like the contract says.
import { cpSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { JSDOM } from "jsdom";
import { afterAll, describe, expect, it } from "vitest";

import { parseGameMessage, withGameCsp, type GameItem } from "../../../app/packages/core/subject-contract/src/game.ts";
import { gameItemToResultItem } from "../../../app/packages/core/subject-contract/src/result.ts";
import { gameDirs } from "../scripts/activityDirs.ts";
import { assembleGame } from "./assemble.ts";

const ROOT = join(import.meta.dirname, "..");
// The starter that `npm run new:activity -- <island> <id> --format game` copies must pass as it is.
const STARTER = join(mkdtempSync(join(tmpdir(), "starter-")), "starter-game");
cpSync(join(ROOT, "islands", "_template", "activities", "_starter-game"), STARTER, { recursive: true });
assembleGame(STARTER);
afterAll(() => rmSync(join(STARTER, ".."), { recursive: true, force: true }));

const GAMES = new Map([...[...gameDirs(ROOT)].map(([id, dir]) => [id, join(ROOT, dir)] as const), ["starter-game", STARTER] as const]);
const ids = [...GAMES.keys()];

type Msg = Record<string, unknown>;
const tick = () => new Promise((r) => setTimeout(r, 0));

/** Small seeded generator for the monkey, so a failure can be replayed. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

async function play(id: string, init: { lang: "en" | "fr"; seed: number; tier: number }, clicks: number, monkeySeed: number) {
  const html = readFileSync(join(GAMES.get(id)!, "game.html"), "utf8");
  const dom = new JSDOM(withGameCsp(html), { runScripts: "dangerously", pretendToBeVisual: true });
  const w = dom.window as unknown as Window & typeof globalThis;
  const raw: unknown[] = [];
  const errors: string[] = [];
  w.addEventListener("message", (e) => raw.push((e as MessageEvent).data));
  w.addEventListener("error", (e) => errors.push(String((e as ErrorEvent).message)));
  const post = async (data: unknown) => { w.dispatchEvent(new w.MessageEvent("message", { data, source: w })); await tick(); };
  await tick();
  await post({ v: 1, type: "init", ...init, reducedMotion: true, sound: false });
  const pick = rng(monkeySeed);
  for (let i = 0; i < clicks; i++) {
    const buttons = Array.from(w.document.querySelectorAll("button")).filter((b) => !b.disabled);
    if (buttons.length === 0) break;
    buttons[Math.floor(pick() * buttons.length)]!.click();
    await tick();
  }
  await post({ v: 1, type: "getResult" });
  const msgs = raw.map((m) => parseGameMessage(m)).filter((m): m is NonNullable<typeof m> => m !== undefined) as unknown as Msg[];
  return { msgs, raw, errors, text: w.document.body.textContent ?? "", lang: w.document.documentElement.lang };
}

const stable = (msgs: Msg[]) => msgs.map((m) => ({ ...m, timeMs: undefined, durationMs: undefined }));

describe("there is at least one game to check", () => {
  it("lists the games", () => expect(ids.length).toBeGreaterThan(1));
});

describe.each(ids)("game %s", (id) => {
  const manifest = JSON.parse(readFileSync(join(GAMES.get(id)!, "activity.json"), "utf8")) as { competencyIds: string[]; tiers: number[]; defaults?: { questionCount?: number } };
  const tier = Math.max(...manifest.tiers);

  it("greets, becomes ready after init, and sends only valid messages", async () => {
    const r = await play(id, { lang: "en", seed: 5, tier }, 0, 1);
    expect(r.msgs.map((m) => m.type).slice(0, 2)).toEqual(["hello", "ready"]);
    expect(r.errors).toEqual([]);
    // Everything the game posted to its parent must be a valid v1 message (the app drops anything else).
    const APP_TO_GAME = ["init", "pause", "resume", "getResult"];
    const own = r.raw.filter((m) => typeof m === "object" && m !== null && (m as { v?: unknown }).v === 1 && !APP_TO_GAME.includes((m as { type: string }).type));
    expect(own.every((m) => parseGameMessage(m) !== undefined)).toBe(true);
  }, 30_000);

  it.each([["en"], ["fr"]] as const)("survives random play in %s: no errors, valid evidence, own competencies, unique questions", async (lang) => {
    const r = await play(id, { lang, seed: 11, tier }, 700, 99);
    expect(r.errors).toEqual([]);
    expect(r.msgs.some((m) => m.type === "error")).toBe(false);
    expect(r.lang).toBe(lang);
    const items = r.msgs.filter((m) => m.type === "item");
    for (const m of items) {
      expect(manifest.competencyIds).toContain(m.competencyId);
      expect(m.attempts as number).toBeGreaterThanOrEqual(1);
    }
    // A finished session may be restarted by the child (Play again): uniqueness holds inside each session, which a final result closes.
    let session: unknown[] = [];
    for (const m of r.msgs) {
      if (m.type === "item") session.push(m.questionId);
      if (m.type === "result" && m.final === true) { expect(new Set(session).size, "a question was asked twice in one session").toBe(session.length); session = []; }
    }
    expect(new Set(session).size, "a question was asked twice in one session").toBe(session.length);
    const last = r.msgs.filter((m) => m.type === "result").at(-1)!;
    expect(last, "getResult must always be answered").toBeDefined();
    expect(last.score as number).toBeGreaterThanOrEqual(0);
    expect(last.score as number).toBeLessThanOrEqual(1);
    expect(last.total).toBe(manifest.defaults?.questionCount ?? 20);
    expect(last.items as number).toBeLessThanOrEqual(last.total as number);
    expect(last.items).toBe(session.length === 0 && last.final === true ? last.items : session.length);
  }, 120_000);

  // The app keeps what the game reports on each question and works out the stars from it (096 W3), so it must hold together.
  it.each([1, 2, 3])("reports questions the app can save and score (monkey %i)", async (monkey) => {
    const r = await play(id, { lang: "en", seed: 40 + monkey, tier: manifest.tiers[monkey % manifest.tiers.length]! }, 500, monkey);
    let session: GameItem[] = [];
    let checked = 0;
    for (const m of r.msgs) {
      if (m.type === "item") {
        const item = m as unknown as GameItem;
        session.push(item);
        checked += 1;
        const same = item.submittedAnswer === item.correctAnswer;
        expect(same, `${item.questionId}: "${item.submittedAnswer}" for "${item.correctAnswer}" is reported as ${item.correct ? "right" : "wrong"}`).toBe(item.correct);
        if (item.attempts > 1 || !item.correct) expect(gameItemToResultItem(item).correct, "only a first try counts as right").toBe(false);
        expect(gameItemToResultItem(item).help).toBe(item.hintsUsed > 0 ? "hint" : "none");
      } else if (m.type === "result") {
        // The game's own count and the app's must agree, or the child sees two different scores.
        expect(m.items).toBe(session.length);
        expect(m.correct).toBe(session.map(gameItemToResultItem).filter((i) => i.correct).length);
        expect(session.reduce((sum, i) => sum + i.timeMs, 0)).toBeLessThanOrEqual((m.durationMs as number) + session.length);
        if (m.final === true) session = [];
      }
    }
    expect(checked, "random play answered no question at all").toBeGreaterThan(0);
  }, 120_000);

  it("is deterministic: the same seed and the same actions give the same messages", async () => {
    const a = await play(id, { lang: "en", seed: 21, tier }, 300, 7);
    const b = await play(id, { lang: "en", seed: 21, tier }, 300, 7);
    expect(stable(a.msgs)).toEqual(stable(b.msgs));
  }, 120_000);

  it("never calls out: no message other than the contract's goes to the parent", async () => {
    const r = await play(id, { lang: "en", seed: 3, tier }, 150, 5);
    const types = new Set(r.msgs.map((m) => m.type));
    for (const t of types) expect(["hello", "ready", "item", "result", "error"]).toContain(t);
  }, 60_000);
});
