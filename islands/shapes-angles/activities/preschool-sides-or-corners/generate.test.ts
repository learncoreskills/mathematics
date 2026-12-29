import { runConformance } from "@learncoreskills/activity-kit";
import { describe, expect, it } from "vitest";

import type { SpotKind } from "../../../../shared/world-games/balloons";
import { APART_FROM_CORNER, judgeLadybird, type Stop } from "../../../../shared/world-games/ladybird";
import activity from "./index";

type P = [number, number];
type Piece = { a: P; b: P; c?: [P, P] };

/** The outline read back from what is drawn, so that the names are checked against the picture. */
function pieces(path: string): Piece[] {
  const out: Piece[] = [];
  let at: P = [0, 0];
  for (const [, cmd, rest] of path.matchAll(/([MLC])([^MLCZ]+)/g)) {
    const n = rest!.trim().split(/\s+/).map(Number);
    const p = (i: number): P => [n[i]!, n[i + 1]!];
    if (cmd === "L") out.push({ a: at, b: p(0) });
    if (cmd === "C") out.push({ a: at, c: [p(0), p(2)], b: p(4) });
    at = p(cmd === "C" ? 4 : 0);
  }
  return out;
}

const point = (e: Piece, t: number): P => {
  const u = 1 - t;
  const mix = (i: 0 | 1): number => (e.c ? u * u * u * e.a[i] + 3 * u * u * t * e.c[0][i] + 3 * u * t * t * e.c[1][i] + t * t * t * e.b[i] : u * e.a[i] + t * e.b[i]);
  return [mix(0), mix(1)];
};
const gap = (p: P, q: P): number => Math.hypot(p[0] - q[0], p[1] - q[1]);
const angleOf = (p: P, q: P): number => Math.atan2(q[1] - p[1], q[0] - p[0]);
/** The places where the edge turns all at once. */
const cornersOf = (all: Piece[]): P[] =>
  all.flatMap((e, i) => {
    const before = all[(i + all.length - 1) % all.length]!;
    const turn = Math.abs(angleOf(point(before, 0.999), before.b) - angleOf(e.a, point(e, 0.001)));
    return Math.min(turn, 2 * Math.PI - turn) > 0.2 ? [e.a] : [];
  });

const roll = (tier: number, seed: number): { q: ReturnType<typeof activity.generateQuestion>; path: string; stops: Stop[] } => {
  const q = activity.generateQuestion(tier, seed);
  const { path, stops } = q["payload"] as { path: string; stops: Stop[] };
  return { q, path, stops };
};

describe("preschool-sides-or-corners", () => {
  it("passes conformance", () => {
    expect(runConformance(activity, { folderName: "preschool-sides-or-corners" }).failures).toEqual([]);
  });

  it("names every dot as the drawn outline says, clear of the corners", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 150; seed++) {
        const { path, stops } = roll(tier, seed);
        const all = pieces(path);
        const corners = cornersOf(all);
        for (const s of stops) {
          const at: P = [s.x, s.y];
          const nearCorner = Math.min(Infinity, ...corners.map((c) => gap(c, at)));
          const on = (curved: boolean): boolean => all.some((e) => !!e.c === curved && Array.from({ length: 201 }, (_, i) => point(e, i / 200)).some((p) => gap(p, at) < 0.5));
          if (s.kind === "corner") expect(nearCorner, `${tier}/${seed}`).toBeLessThan(0.1);
          else {
            expect(nearCorner, `${tier}/${seed}`).toBeGreaterThanOrEqual(APART_FROM_CORNER - 0.1);
            expect(on(s.kind === "curve"), `${tier}/${seed}: ${s.kind}`).toBe(true);
          }
          // The ladybird stays on the board.
          for (const v of [s.x + 8 * s.nx, s.y + 8 * s.ny]) expect(v > 2 && v < 98, `${tier}/${seed}`).toBe(true);
        }
      }
    }
  });

  it("accepts only the right name for every stop", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 60; seed++) {
        const { q, stops } = roll(tier, seed);
        const right = stops.map((s) => s.kind);
        expect(activity.validateAnswer(q, judgeLadybird(stops, right)).correct).toBe(true);
        right.forEach((kind, i) => {
          for (const other of (tier === 1 ? ["corner", "side"] : ["corner", "side", "curve"]) as SpotKind[]) {
            if (other === kind) continue;
            const verdict = judgeLadybird(stops, right.map((k, j) => (j === i ? other : k)));
            expect(activity.validateAnswer(q, verdict).correct).toBe(false);
            expect(q["optionIds"]).toContain(verdict);
          }
        });
      }
    }
  });

  it("asks every name often, never by taking turns, with more stops as tiers rise", () => {
    for (const tier of [1, 2, 3]) {
      const seen: Record<string, number> = {};
      const orders = new Set<string>();
      for (let seed = 1; seed <= 100; seed++) {
        const kinds = roll(tier, seed).stops.map((s) => s.kind);
        expect(kinds).toHaveLength(tier + 3);
        for (const k of kinds) seen[k] = (seen[k] ?? 0) + 1;
        if (new Set(kinds).size === 2) expect(kinds.every((k, i) => i === 0 || k !== kinds[i - 1])).toBe(false);
        orders.add(kinds.join());
      }
      expect(Object.keys(seen).sort()).toEqual(tier === 1 ? ["corner", "side"] : ["corner", "curve", "side"]);
      for (const n of Object.values(seen)) expect(n).toBeGreaterThan(60);
      expect(orders.size).toBeGreaterThan(8);
    }
  });

  it("asks for both a straight side and a curved edge in every tier 2 round, on varied shapes", () => {
    const shapes = new Set<string>();
    for (let seed = 1; seed <= 100; seed++) {
      const { q, stops } = roll(2, seed);
      expect(stops.map((s) => s.kind), `seed ${seed}`).toEqual(expect.arrayContaining(["side", "curve"]));
      shapes.add((q["payload"] as { shape: string }).shape);
    }
    expect(shapes.size).toBe(6);
  });

  it("speaks English and French", () => {
    for (const tier of [1, 2, 3]) {
      for (let seed = 1; seed <= 20; seed++) {
        const { q } = roll(tier, seed);
        for (const lang of ["en", "fr"] as const) expect(JSON.stringify(activity.toPresentation!(q, lang).presentation)).not.toMatch(/undefined|NaN|§/);
      }
    }
  });
});
