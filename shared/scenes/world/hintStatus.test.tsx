import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { SceneView, type SceneOutcome } from "@learncoreskills/activity-ui";

import { resetHintStreak } from "../fractopia/games/GameShell.js";
import "../../registerScenes.js";

// F-2026-12-17-0102: one shared, polite status region under the stage with the tagged reason for the answer given,
// else the hint ladder for the number of consecutive wrong outcomes. Nothing renders for games with neither.

const skin = (c1: string) => ({
  land: "G1",
  hero: "x",
  c1,
  c2: "#ddd",
  ink: "#000",
  deco: [],
  treat: "x",
  place: "Operon",
  world: "op",
  style: "balloon",
  vehicle: "train",
});

const HOOKS = {
  "hint.1": "Hint one: look at the ones first.",
  "hint.2": "Hint two: carry the ten.",
  "hint.3": "Hint three: 7 + 5 makes a ten.",
  reasonFor: JSON.stringify({ tagged: "You added the tens only." }),
};

function pickScene(ui: Record<string, string>, c1 = "#111") {
  return {
    type: "world-game",
    game: "pick",
    skin: skin(c1),
    ui: { title: "Pick", help: "Help", right: "Right!", wrong: "Not quite", ...ui },
    options: [
      { id: "ok", label: "Okay" },
      { id: "bad", label: "Bad" },
      { id: "tagged", label: "Tagged" },
    ],
  } as never;
}

/** A tiny host: it sets the outcome from the answer, and `Next` mounts a fresh question (like a new round). */
function Host({ scene }: { scene: never }) {
  const [round, setRound] = useState(0);
  const [outcome, setOutcome] = useState<SceneOutcome>("pending");
  return (
    <>
      <SceneView
        key={round}
        scene={scene}
        label="game"
        outcome={outcome}
        reducedMotion
        onAnswer={(a) => setOutcome(a === "ok" ? "correct" : "wrong")}
      />
      <button
        type="button"
        onClick={() => {
          setOutcome("pending");
          setRound((r) => r + 1);
        }}
      >
        Next
      </button>
    </>
  );
}

const user = userEvent.setup({ delay: null });
const answer = (name: string) => user.click(screen.getByRole("button", { name }));
const next = () => user.click(screen.getByRole("button", { name: "Next" }));
const status = () => screen.queryByRole("status", { name: "Help" });

beforeEach(() => resetHintStreak());
afterEach(cleanup);

describe("shared hint and reason status region", () => {
  it("shows hint.1 with an icon and a tone class after the first wrong answer", async () => {
    render(<Host scene={pickScene(HOOKS)} />);
    expect(status()?.textContent).toBe("");
    await answer("Bad");
    const region = status()!;
    expect(region.textContent).toContain(HOOKS["hint.1"]);
    expect(region.getAttribute("aria-live")).toBe("polite");
    const icon = region.querySelector("[aria-hidden='true']");
    expect(icon?.textContent?.trim()).not.toBe("");
    expect(region.className).toContain("fg-help--hint");
    expect(region.textContent).not.toContain("Not quite");
  });

  it("climbs the ladder on consecutive wrong answers: wrong, wrong -> hint.2", async () => {
    render(<Host scene={pickScene(HOOKS)} />);
    await answer("Bad");
    await next();
    await answer("Bad");
    expect(status()!.textContent).toContain(HOOKS["hint.2"]);
    await next();
    await answer("Bad");
    expect(status()!.textContent).toContain(HOOKS["hint.3"]);
    await next();
    await answer("Bad");
    expect(status()!.textContent).toContain(HOOKS["hint.3"]); // stops at the top rung
  });

  it("restarts the ladder after a correct answer: wrong, correct, wrong -> hint.1 (not hint.2)", async () => {
    render(<Host scene={pickScene(HOOKS)} />);
    await answer("Bad");
    await next();
    await answer("Okay");
    expect(status()!.textContent).toBe("");
    await next();
    await answer("Bad");
    const text = status()!.textContent ?? "";
    expect(text).toContain(HOOKS["hint.1"]);
    expect(text).not.toContain(HOOKS["hint.2"]);
  });

  it("restarts the ladder when the activity changes", async () => {
    const view = render(<Host scene={pickScene(HOOKS, "#111")} />);
    await answer("Bad");
    view.unmount();
    render(<Host scene={pickScene(HOOKS, "#222")} />);
    await answer("Bad");
    expect(status()!.textContent).toContain(HOOKS["hint.1"]);
  });

  it("shows the tagged reason for the answer given, else the ladder hint", async () => {
    render(<Host scene={pickScene(HOOKS)} />);
    await answer("Tagged");
    expect(status()!.textContent).toContain("You added the tens only.");
    expect(status()!.textContent).not.toContain(HOOKS["hint.1"]);
    await next();
    await answer("Bad"); // untagged: falls back to the ladder, at the second consecutive wrong
    expect(status()!.textContent).toContain(HOOKS["hint.2"]);
  });

  it("a child who repeats a tagged slip gets the reason and the stronger rung (F-2026-12-17-0202)", async () => {
    render(<Host scene={pickScene(HOOKS)} />);
    await answer("Tagged");
    expect(status()!.textContent).toContain("You added the tens only.");
    expect(status()!.textContent).not.toContain(HOOKS["hint.1"]); // first wrong: the reason alone
    expect(status()!.className).toContain("fg-help--reason");
    await next();
    await answer("Tagged");
    expect(status()!.textContent).toContain("You added the tens only.");
    expect(status()!.textContent).toContain(HOOKS["hint.2"]);
    await next();
    await answer("Tagged");
    expect(status()!.textContent).toContain(HOOKS["hint.3"]);
  });

  it("works with a reason only and with a ladder only", async () => {
    const view = render(<Host scene={pickScene({ reasonFor: HOOKS.reasonFor })} />);
    await answer("Bad");
    expect(status()!.textContent).toBe("");
    await next();
    await answer("Tagged");
    expect(status()!.textContent).toContain("You added the tens only.");
    view.unmount();
    resetHintStreak();
    render(<Host scene={pickScene({ "hint.1": HOOKS["hint.1"] })} />);
    await answer("Tagged");
    expect(status()!.textContent).toContain(HOOKS["hint.1"]);
  });

  it("adds no node when the game has no hint or reason", async () => {
    const view = render(<Host scene={pickScene({})} />);
    expect(screen.queryByRole("status")).toBeNull();
    await answer("Bad");
    expect(screen.queryByRole("status")).toBeNull();
    expect(view.container.querySelector(".fg-help")).toBeNull();
    // the only live region left is the existing result line
    expect(view.container.querySelectorAll("[aria-live]").length).toBe(1);
  });

  it("is never focusable and does not take focus", async () => {
    render(<Host scene={pickScene(HOOKS)} />);
    await answer("Bad");
    const region = status()!;
    expect(region.hasAttribute("tabindex")).toBe(false);
    expect(region.contains(document.activeElement)).toBe(false);
    expect(document.activeElement).not.toBe(region);
    expect(region.querySelectorAll("button,a,[tabindex]").length).toBe(0);
  });

  it("is still when motion is reduced: no animation on the region", async () => {
    render(<Host scene={pickScene(HOOKS)} />);
    await answer("Bad");
    await act(async () => {});
    const css = [...document.querySelectorAll("style")].map((s) => s.textContent).join("\n");
    expect(css).toMatch(/prefers-reduced-motion:reduce\)\{[^}]*\.fg \*/);
    expect(css).toMatch(/\.fg-help[^{]*\{[^}]*\}/);
    const rule = /\.fg \.fg-help\{[^}]*\}/.exec(css)?.[0] ?? "";
    expect(rule).not.toMatch(/animation|transition/);
  });
});
