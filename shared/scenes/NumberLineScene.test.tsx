import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { isTapGated, SceneView } from "@learncoreskills/activity-ui";

import "../registerScenes.js";
import type { NumberLineScene as LineData } from "./types.js";

const line = (hop?: 1 | -1): LineData => ({
  type: "number-line",
  min: 0,
  max: 10,
  step: 1,
  marked: [5],
  ...(hop !== undefined && { hop }),
});

function renderScene(scene: LineData) {
  const onReady = vi.fn();
  const utils = render(<SceneView scene={scene} label="One more" outcome="pending" reducedMotion onReady={onReady} />);
  return { ...utils, onReady };
}

describe("number-line +1 / -1 hop mode (F8)", () => {
  it("is tap-gated only in hop mode", () => {
    expect(isTapGated(line(1))).toBe(true);
    expect(isTapGated(line())).toBe(false);
  });

  it("hops the number-line frog one tick and unlocks", async () => {
    const user = userEvent.setup();
    const { container, onReady } = renderScene(line(-1));
    expect(container.querySelectorAll(".nl-hop")).toHaveLength(0);
    await user.click(screen.getByRole("button", { name: "Hop back one" }));
    expect(container.querySelectorAll(".nl-hop")).toHaveLength(1);
    expect(screen.getByRole("status")).toHaveTextContent("Hopped back one");
    expect(onReady).toHaveBeenCalledOnce();
  });

  it("will not hop off the end of the line", () => {
    renderScene({ ...line(1), marked: [10] });
    expect(screen.getByRole("button", { name: "Hop on one" })).toBeDisabled();
  });
});

describe("number-line scene (moved from ActivityStage tests)", () => {
  const scene: LineData = { type: "number-line", min: 0, max: 10, step: 2, marked: [2, 4, 6], unknown: 8 };
  const renderStage = (s: LineData, outcome: "pending" | "correct" | "wrong" = "pending") =>
    render(<SceneView scene={s} label="2, 4, 6" outcome={outcome} reducedMotion />);

  it("labels every tick, draws a hop between consecutive known values and a '?' on the unknown", () => {
    renderStage(scene);
    const el = screen.getByRole("img", { name: "2, 4, 6" });
    expect(el.querySelectorAll(".nl-tick")).toHaveLength(6);
    expect(el.querySelectorAll(".nl-hop:not(.nl-hop--next)")).toHaveLength(2);
    expect(el.querySelector(".nl-unknown")).toHaveTextContent("?");
    expect(el.querySelector(".nl-frog")).not.toHaveClass("nl-frog--hop");
  });

  it("reveals the value and makes the frog hop onto it on a correct answer", () => {
    renderStage(scene, "correct");
    const el = screen.getByRole("img");
    expect(el.querySelector(".nl-unknown")).toHaveTextContent("8");
    expect(el.querySelector(".nl-unknown")).toHaveClass("nl-unknown--correct");
    expect(el.querySelector(".nl-frog")).toHaveClass("nl-frog--hop");
  });

  it("reveals the value without a hop on a wrong answer", () => {
    renderStage(scene, "wrong");
    const el = screen.getByRole("img");
    expect(el.querySelector(".nl-unknown")).toHaveClass("nl-unknown--wrong");
    expect(el.querySelector(".nl-frog")).not.toHaveClass("nl-frog--hop");
  });

  it("survives a degenerate scene (zero step, no marks)", () => {
    renderStage({ type: "number-line", min: 5, max: 5, step: 0, marked: [] });
    const el = screen.getByRole("img");
    expect(el.querySelectorAll(".nl-tick")).toHaveLength(0);
    expect(el.querySelector(".nl-frog")).toBeNull();
  });
});
