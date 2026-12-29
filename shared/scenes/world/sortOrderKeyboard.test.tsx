import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { SceneView } from "@learncoreskills/activity-ui";

import "../../registerScenes.js";
import { WORLD_STRINGS_EN as EN, WORLD_STRINGS_FR as FR } from "../../world-games/strings.js";

// F-2026-12-16-3002: after each tap the activated card left the page, so keyboard focus fell to the body; placed
// cards could not be taken back; and a bin's aria-label hid the cards inside it from screen readers.

const skin = {
  land: "G1",
  hero: "x",
  c1: "#ccc",
  c2: "#ddd",
  ink: "#000",
  deco: [],
  treat: "x",
  place: "x",
  world: "alg",
  style: "balloon",
  vehicle: "train",
};
const ui = {
  title: "Sort",
  pile: "Cards",
  pickCard: "Tap a card.",
  pickBin: "Now tap a bin.",
  bin: "Put it in",
  asc: "Smallest first",
  desc: "Biggest first",
  yard: "Waiting",
  reset: "Again",
  go: "Go",
  undo: "Take back",
};
const items = [
  { id: "a", label: "2" },
  { id: "b", label: "5" },
  { id: "c", label: "8" },
];

function setup(scene: Record<string, unknown>) {
  const onAnswer = vi.fn();
  const view = render(
    <SceneView
      scene={{ type: "world-game", skin, ui, ...scene } as never}
      label="game"
      outcome="pending"
      reducedMotion
      onAnswer={onAnswer}
    />,
  );
  return { onAnswer, ...view };
}

const sortScene = {
  game: "sort",
  items,
  bins: [
    { id: "x", label: "Small" },
    { id: "y", label: "Big" },
  ],
};

describe("strings", () => {
  it("ships the undo label in English and French", () => {
    expect(EN["ui.undo"]).toBeTruthy();
    expect(FR["ui.undo"]).toBeTruthy();
    expect(FR["ui.undo"]).not.toBe(EN["ui.undo"]);
  });
});

describe("SortGame keyboard support", () => {
  const user = userEvent.setup({ delay: null });

  it("moves focus to the next card after a placement", async () => {
    setup(sortScene);
    screen.getByRole("button", { name: "2" }).focus();
    await user.keyboard("{Enter}");
    screen.getByRole("button", { name: "Put it in Small" }).focus();
    await user.keyboard("{Enter}");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "5" }));
  });

  it("lets a placed card be taken back, and focuses it again", async () => {
    const { onAnswer } = setup(sortScene);
    await user.click(screen.getByRole("button", { name: "2" }));
    await user.click(screen.getByRole("button", { name: "Put it in Small" }));
    const back = screen.getByRole("button", { name: "Take back 2" });
    await user.click(back);
    const pile = within(screen.getByRole("group", { name: "Cards" }));
    expect(pile.getAllByRole("button")).toHaveLength(3);
    expect(document.activeElement).toBe(pile.getByRole("button", { name: "2" }));
    expect(onAnswer).not.toHaveBeenCalled();
  });

  it("describes what is in a bin to screen readers", async () => {
    setup(sortScene);
    await user.click(screen.getByRole("button", { name: "5" }));
    await user.click(screen.getByRole("button", { name: "Put it in Big" }));
    const id = screen.getByRole("button", { name: "Put it in Big" }).getAttribute("aria-describedby");
    expect(id).toBeTruthy();
    expect(document.getElementById(id!)!.textContent).toBe("5");
    expect(screen.getByRole("button", { name: "Put it in Small" })).not.toHaveAttribute("aria-describedby");
  });

  it("still answers once every card is placed", async () => {
    const { onAnswer } = setup(sortScene);
    for (const [card, bin] of [["2", "Small"], ["5", "Big"], ["8", "Big"]] as const) {
      await user.click(screen.getByRole("button", { name: card }));
      await user.click(screen.getByRole("button", { name: `Put it in ${bin}` }));
    }
    expect(onAnswer).toHaveBeenCalledWith("a=x,b=y,c=y");
  });
});

describe("OrderGame keyboard support", () => {
  const user = userEvent.setup({ delay: null });
  const orderScene = { game: "order", items, dir: "asc" };
  const yard = () => within(screen.getByRole("group", { name: "Waiting" }));

  it("moves focus to the next waiting card, then to Go", async () => {
    setup(orderScene);
    await user.click(yard().getByRole("button", { name: "5" }));
    expect(document.activeElement).toBe(yard().getByRole("button", { name: "2" }));
    await user.click(yard().getByRole("button", { name: "2" }));
    await user.click(yard().getByRole("button", { name: "8" }));
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Go" }));
  });

  it("takes a loaded car back to the yard", async () => {
    const { onAnswer } = setup(orderScene);
    await user.click(yard().getByRole("button", { name: "5" }));
    await user.click(screen.getByRole("button", { name: "Take back 5" }));
    expect(yard().getAllByRole("button")).toHaveLength(3);
    expect(document.activeElement).toBe(yard().getByRole("button", { name: "5" }));
    for (const l of ["2", "5", "8"]) await user.click(yard().getByRole("button", { name: l }));
    await user.click(screen.getByRole("button", { name: "Go" }));
    expect(onAnswer).toHaveBeenCalledWith("a,b,c");
  });
});
