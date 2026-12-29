import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import type { OrdinalQueueScene as QueueData } from "./types.js";

import { keyParityGaps, keysWithPrefix } from "@web-i18n/keyParity.js";
import { ordinalQueueFlaw } from "./OrdinalQueueScene.js";
import { SceneView } from "@learncoreskills/activity-ui";
import "../registerScenes.js";
import type { SceneOutcome } from "@learncoreskills/activity-ui";

const queue = (extra: Partial<QueueData> = {}): QueueData => ({
  type: "ordinal-queue",
  glyphs: ["🐻", "🐻", "🐻", "🐻", "🐻"],
  direction: "ltr",
  target: 2,
  mode: "pick",
  badges: true,
  ...extra,
});

function renderScene(scene: QueueData, outcome: SceneOutcome = "pending") {
  const onAnswer = vi.fn();
  const utils = render(<SceneView scene={scene} label="Which is second?" outcome={outcome} reducedMotion onAnswer={onAnswer} />);
  const item = (n: number) => screen.getByRole("button", { name: `Object ${n.toString()} of 5` });
  return { ...utils, onAnswer, item };
}

describe("ordinal-queue scene (F6)", () => {
  it("shows the START flag, ordinal badges and >=44px named objects", () => {
    const { container } = renderScene(queue());
    expect(screen.getByRole("img", { name: "Start flag: count from here" })).toBeInTheDocument();
    expect(Array.from(container.querySelectorAll(".oq-badge")).map((b) => b.textContent)).toEqual(["1st", "2nd", "3rd", "4th", "5th"]);
    for (const b of container.querySelectorAll("button")) expect(b.className).toContain("sk-target");
  });

  it("puts the flag at the start end whichever way the queue runs", () => {
    for (const direction of ["ltr", "rtl", "ttb", "btt"] as const) {
      const { container, unmount } = renderScene(queue({ direction }));
      expect(container.querySelector(`.oq--${direction}`)).not.toBeNull();
      expect(container.querySelector(".oq-row")!.firstElementChild).toHaveClass("oq-start");
      unmount();
    }
  });

  it("submits a tapped place at once in pick mode (mouse or keyboard)", async () => {
    const user = userEvent.setup();
    const { item, onAnswer } = renderScene(queue());
    item(4).focus();
    await user.keyboard(" ");
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith("4");
    expect(item(2)).toBeDisabled();
  });

  it("colours the tapped object, lets the child change it, and submits with Done", async () => {
    const user = userEvent.setup();
    const { item, onAnswer, container } = renderScene(queue({ mode: "colour" }));
    const done = screen.getByRole("button", { name: "Done" });
    expect(done).toBeDisabled();
    await user.click(item(3));
    expect(item(3)).toHaveAttribute("aria-pressed", "true");
    await user.click(item(2));
    expect(container.querySelectorAll(".oq-item--chosen")).toHaveLength(1);
    expect(item(2)).toHaveAttribute("aria-pressed", "true");
    await user.click(done);
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith("2");
  });

  it("names the mistake: next door, wrong end, or other", () => {
    const scene = queue({ target: 2 });
    expect(ordinalQueueFlaw(scene, "2")).toBeNull();
    expect(ordinalQueueFlaw(scene, "3")).toBe("scene.ordinal-queue.neighbour");
    expect(ordinalQueueFlaw(scene, "4")).toBe("scene.ordinal-queue.wrongEnd");
    expect(ordinalQueueFlaw(scene, "5")).toBe("scene.ordinal-queue.wrong");
  });

  it("shows the hint after a wrong answer and marks the right place", async () => {
    const user = userEvent.setup();
    const scene = queue();
    const { item, container, rerender } = renderScene(scene);
    await user.click(item(4));
    rerender(<SceneView scene={scene} label="q" outcome="wrong" reducedMotion onAnswer={vi.fn()} />);
    expect(container.querySelector(".oq-flaw")).toHaveTextContent("Start at the flag");
    expect(container.querySelector(".oq-item--target")).not.toBeNull();
  });

  it("has en and fr text for every key", () => {
    const gaps = keyParityGaps([...keysWithPrefix("scene.ordinal-queue."), ...keysWithPrefix("ordinal.")]);
    expect(gaps.en).toEqual([]);
    expect(gaps.fr).toEqual([]);
  });
});
