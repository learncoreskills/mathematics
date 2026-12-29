import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { SceneView } from "@learncoreskills/activity-ui";

import "../../registerScenes.js";

// F-2026-12-16-1000: the G1 growing-pattern keypad shows steps 1 to 3 as stairs of tiles above the screen.

const scene = {
  type: "world-game",
  game: "keypad",
  expr: "5 → ?",
  picture: { kind: "stairs", steps: [3, 5, 7] },
  allowNeg: false,
  allowDot: false,
  maxLen: 3,
  skin: { land: "G1", hero: "x", c1: "#ccc", c2: "#ddd", ink: "#000", deco: [], treat: "x", place: "x", world: "alg", style: "balloon", vehicle: "train" },
  ui: { title: "Keypad", screen: "Screen", minus: "Minus", dot: "Dot", erase: "Erase", go: "Go" },
} as never;

describe("keypad with a stairs picture", () => {
  it("draws one row per step with that many tiles", () => {
    const { container } = render(<SceneView scene={scene} label="game" outcome="pending" reducedMotion onAnswer={vi.fn()} />);
    const rows = [...container.querySelectorAll(".wp-stairs .ws-row")];
    expect(rows.length).toBe(3);
    expect(rows.map((r) => r.querySelectorAll(".ws-tile").length)).toEqual([3, 5, 7]);
    expect(rows.map((r) => r.querySelector("b")!.textContent)).toEqual(["1", "2", "3"]);
  });
});
