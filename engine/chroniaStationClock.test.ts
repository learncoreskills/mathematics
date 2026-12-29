// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";

import { GAME_CSP, parseGameMessage, withGameCsp } from "../../../app/packages/core/subject-contract/src/game.ts";

const HTML = readFileSync(join(import.meta.dirname, "..", "islands", "time", "activities", "chronia-station-clock-g2", "game.html"), "utf8");

type Msg = Record<string, unknown>;

/** Loads the game as a top-level page (so `parent === window`) and talks to it like the app does. */
async function boot(init: Partial<{ lang: "en" | "fr"; seed: number; tier: number }> = {}) {
  const dom = new JSDOM(withGameCsp(HTML), { runScripts: "dangerously", pretendToBeVisual: true });
  const w = dom.window as unknown as Window & typeof globalThis;
  const out: Msg[] = [];
  w.addEventListener("message", (e) => { const m = parseGameMessage((e as MessageEvent).data); if (m) out.push(m as unknown as Msg); });
  const tick = () => new Promise((r) => setTimeout(r, 0));
  const post = async (data: unknown) => { w.dispatchEvent(new w.MessageEvent("message", { data, source: w })); await tick(); };
  await tick();
  await post({ v: 1, type: "init", lang: init.lang ?? "en", seed: init.seed ?? 7, tier: init.tier ?? 3, reducedMotion: true, sound: false });
  const $ = (id: string) => w.document.getElementById(id) as HTMLButtonElement;
  const click = async (id: string) => { $(id).click(); await tick(); };
  /** The clock's aria-label ends with the target time, e.g. "Station clock: 4:35". */
  const target = () => {
    const label = w.document.querySelector("svg.clock")!.getAttribute("aria-label")!;
    const m = /(\d+)(?::| heures | h )(\d+)$/.exec(label)!;
    return { h: Number(m[1]), m: Number(m[2]) };
  };
  const board = () => ({ h: Number($("hv").textContent), m: Number($("mv").textContent) });
  const setBoard = async (t: { h: number; m: number }) => {
    for (let i = 0; i < 12 && board().h !== t.h; i++) await click("hUp");
    for (let i = 0; i < 12 && board().m !== t.m; i++) await click("mUp");
  };
  return { w, out, $, click, target, board, setBoard, post };
}

const stable = (msgs: Msg[]) => msgs.map((m) => ({ ...m, timeMs: undefined, durationMs: undefined }));

describe("chronia-station-clock-g2 (reference game)", () => {
  it("says hello, then ready after init, and shows the intro", async () => {
    const g = await boot();
    expect(g.out.map((m) => m.type)).toEqual(["hello", "ready"]);
    expect(g.$("start")).not.toBeNull();
  });

  it("ignores messages that do not come from its parent", async () => {
    const g = await boot();
    g.w.dispatchEvent(new g.w.MessageEvent("message", { data: { v: 1, type: "init", lang: "fr", seed: 1, tier: 1, reducedMotion: true, sound: false }, source: null }));
    await new Promise((r) => setTimeout(r, 0));
    expect(g.out.filter((m) => m.type === "ready")).toHaveLength(1);
    expect(g.w.document.documentElement.lang).toBe("en");
  });

  it("plays a perfect session: 20 first-try items, then a result of 1", async () => {
    const g = await boot();
    await g.click("start");
    for (let i = 0; i < 20; i++) {
      await g.setBoard(g.target());
      await g.click("send");
      await g.click("next");
    }
    const items = g.out.filter((m) => m.type === "item");
    expect(items).toHaveLength(20);
    expect(items.every((m) => m.correct === true && m.attempts === 1 && m.hintsUsed === 0 && m.competencyId === "math.time.five-minutes-quarter-hour")).toBe(true);
    expect(new Set(items.map((m) => m.questionId)).size).toBe(20);
    expect(g.out.at(-1)).toMatchObject({ type: "result", score: 1, items: 20, correct: 20, total: 20, final: true });
  }, 30_000);

  it("gives a hint after a wrong try, then reveals after three, with partial credit", async () => {
    const g = await boot({ tier: 1 });
    await g.click("start");
    const t = g.target();
    await g.click("send");
    expect(g.w.document.getElementById("msg")!.textContent).toMatch(/short hand|long hand/);
    await g.setBoard(t);
    await g.click("send");
    await g.click("next");
    const first = g.out.filter((m) => m.type === "item")[0]!;
    expect(first).toMatchObject({ correct: true, attempts: 2, hintsUsed: 1 });
    // second round: fail all three tries -> revealed, wrong, two hints, misconception named
    await g.click("send"); await g.click("send"); await g.click("send");
    const second = g.out.filter((m) => m.type === "item")[1]!;
    expect(second).toMatchObject({ correct: false, attempts: 3, hintsUsed: 2 });
    expect(typeof second.misconception).toBe("string");
    expect(g.$("send").disabled).toBe(true);
    expect(g.board()).toEqual(g.target());
  });

  it("is deterministic: same seed and actions give identical messages; another seed differs", async () => {
    const run = async (seed: number) => {
      const g = await boot({ seed });
      await g.click("start");
      const targets: string[] = [];
      for (let i = 0; i < 20; i++) { const t = g.target(); targets.push(`${t.h}:${t.m}`); await g.setBoard(t); await g.click("send"); await g.click("next"); }
      return { targets, msgs: stable(g.out) };
    };
    const a = await run(11), b = await run(11), c = await run(12);
    expect(a).toEqual(b);
    expect(a.targets).not.toEqual(c.targets);
    expect(new Set(a.targets).size).toBe(20);
  }, 30_000);

  it("asks 20 different questions at every tier, including the smallest pool", async () => {
    for (const tier of [1, 2, 3]) {
      const g = await boot({ tier, seed: 3 });
      await g.click("start");
      const seen = new Set<string>();
      for (let i = 0; i < 20; i++) { const t = g.target(); seen.add(`${t.h}:${t.m}`); await g.setBoard(t); await g.click("send"); await g.click("next"); }
      expect(seen.size, `tier ${tier}`).toBe(20);
    }
  }, 30_000);

  it("respects the tier: minutes are only 0/30 at tier 1 and quarter hours at tier 2", async () => {
    for (const [tier, allowed] of [[1, [0, 30]], [2, [0, 15, 30, 45]]] as const) {
      const g = await boot({ tier });
      await g.click("start");
      for (let i = 0; i < 20; i++) {
        expect(allowed).toContain(g.target().m);
        await g.setBoard(g.target()); await g.click("send"); await g.click("next");
      }
    }
  }, 30_000);

  it("speaks French when asked, with the French time format", async () => {
    const g = await boot({ lang: "fr" });
    expect(g.w.document.documentElement.lang).toBe("fr");
    await g.click("start");
    expect(g.w.document.body.textContent).toContain("Train 1 sur 20");
    await g.setBoard(g.target()); await g.click("send");
    expect(g.w.document.getElementById("msg")!.textContent).toMatch(/\d+ h \d\d/);
  });

  it("pauses: input is ignored until resume", async () => {
    const g = await boot();
    await g.click("start");
    await g.setBoard(g.target());
    await g.post({ v: 1, type: "pause" });
    expect(g.w.document.getElementById("overlay")).not.toBeNull();
    await g.click("send");
    expect(g.out.filter((m) => m.type === "item")).toHaveLength(0);
    await g.post({ v: 1, type: "resume" });
    await g.click("send");
    expect(g.out.filter((m) => m.type === "item")).toHaveLength(1);
  });

  it("lets the site ask for score and time at any moment, and reports the final result with time", async () => {
    let clock = 1000;
    const g = await boot();
    (g.w.performance as { now: () => number }).now = () => clock;
    await g.post({ v: 1, type: "getResult" });
    expect(g.out.at(-1)).toMatchObject({ type: "result", score: 0, items: 0, total: 20, durationMs: 0, final: false });
    await g.click("start");
    clock += 4000;
    await g.setBoard(g.target()); await g.click("send"); // 1.0
    clock += 6000;
    await g.click("next");
    await g.click("send"); // wrong, 1 try
    await g.post({ v: 1, type: "getResult" });
    expect(g.out.at(-1)).toMatchObject({ type: "result", items: 1, correct: 1, score: 1, total: 20, final: false, durationMs: 10000 });
    for (let i = 1; i < 20; i++) { if (i > 1) await g.click("next"); await g.setBoard(g.target()); await g.click("send"); clock += 1000; }
    await g.click("next");
    const last = g.out.at(-1)!;
    expect(last).toMatchObject({ type: "result", final: true, items: 20, total: 20 });
    expect(last.durationMs).toBe(10000 + 19000);
    expect(g.w.document.body.textContent).toMatch(/Time: 0 min 29 s/);
    await g.post({ v: 1, type: "getResult" });
    expect(g.out.at(-1)).toMatchObject({ final: true, durationMs: 29000 });
  }, 30_000);

  it("does not count paused time", async () => {
    let clock = 0;
    const g = await boot();
    (g.w.performance as { now: () => number }).now = () => clock;
    await g.click("start");
    clock += 2000;
    await g.post({ v: 1, type: "pause" });
    clock += 60000;
    await g.post({ v: 1, type: "getResult" });
    expect(g.out.at(-1)).toMatchObject({ durationMs: 2000 });
    await g.post({ v: 1, type: "resume" });
    clock += 3000;
    await g.post({ v: 1, type: "getResult" });
    expect(g.out.at(-1)).toMatchObject({ durationMs: 5000 });
  });

  it("every control is a real button with an accessible name, and the CSP forbids the network", async () => {
    const g = await boot();
    await g.click("start");
    for (const b of Array.from(g.w.document.querySelectorAll("button"))) expect((b.getAttribute("aria-label") ?? b.textContent ?? "").trim()).not.toBe("");
    expect(g.w.document.querySelector('meta[http-equiv="Content-Security-Policy"]')!.getAttribute("content")).toBe(GAME_CSP);
  });
});
