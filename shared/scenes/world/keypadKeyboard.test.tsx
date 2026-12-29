import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { SceneView } from "@learncoreskills/activity-ui";

import "../../registerScenes.js";
import { WORLD_STRINGS_EN, WORLD_STRINGS_FR } from "../../world-games/strings.js";

// F-2026-12-16-3003: the keypad answered to taps only, and read each tap twice to screen readers.

const scene = {
  type: "world-game",
  game: "keypad",
  expr: "3 + ?",
  allowNeg: false,
  allowDot: false,
  maxLen: 3,
  skin: {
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
  },
  ui: { title: "Keypad", screen: "Screen", minus: "Minus", dot: "Dot", erase: "Erase", cleared: "Cleared", go: "Go" },
} as never;

function setup() {
  const onAnswer = vi.fn();
  const view = render(
    <SceneView scene={scene} label="game" outcome="pending" reducedMotion onAnswer={onAnswer} />,
  );
  return { onAnswer, ...view };
}

describe("keypad keyboard support", () => {
  const user = userEvent.setup({ delay: null });

  it("types digits, erases with Backspace and submits with Enter", async () => {
    const { onAnswer, container } = setup();
    await user.keyboard("12");
    expect(container.querySelector(".kp-val")!.textContent).toContain("12");
    await user.keyboard("{Backspace}");
    expect(container.querySelector(".kp-val")!.textContent).not.toContain("12");
    await user.keyboard("7{Enter}");
    expect(onAnswer).toHaveBeenCalledTimes(1);
    expect(onAnswer).toHaveBeenCalledWith("17");
  });

  // BUG-5: Enter used to press the clicked key again (4, then 6 3 Enter became 4634).
  it("mixes mouse and keyboard: click 4, type 63, Enter sends 463", async () => {
    const onAnswer = vi.fn();
    render(<SceneView scene={{ ...(scene as object), maxLen: 5 } as never} label="game" outcome="pending" reducedMotion onAnswer={onAnswer} />);
    await user.click(screen.getByRole("button", { name: "4" }));
    expect(screen.getByRole("button", { name: "4" })).toHaveFocus();
    await user.keyboard("63{Enter}");
    expect(onAnswer).toHaveBeenCalledTimes(1);
    expect(onAnswer).toHaveBeenCalledWith("463");
  });

  it("sends after another clicked button, but leaves Enter to a button reached with Tab", async () => {
    const { onAnswer } = setup();
    const other = document.createElement("button");
    const pressed = vi.fn();
    other.addEventListener("click", pressed);
    document.body.append(other);
    try {
      await user.keyboard("1");
      other.focus();
      await user.keyboard("{Enter}");
      expect(pressed).toHaveBeenCalledTimes(1);
      expect(onAnswer).not.toHaveBeenCalled();
      await user.keyboard("2{Enter}");
      expect(pressed).toHaveBeenCalledTimes(1);
      expect(onAnswer).toHaveBeenCalledWith("12");
    } finally {
      other.remove();
    }
  });

  it("lets every key be used with the keyboard alone: Enter for the first digit, Space for all", async () => {
    const { onAnswer } = setup();
    screen.getByRole("button", { name: "8" }).focus();
    await user.keyboard("{Enter}");
    await user.keyboard(" ");
    screen.getByRole("button", { name: "Erase" }).focus();
    await user.keyboard(" ");
    screen.getByRole("button", { name: "3" }).focus();
    await user.keyboard(" ");
    await user.keyboard("{Enter}");
    expect(onAnswer).toHaveBeenCalledWith("83");
  });

  it("ignores letters and does nothing on Enter when empty", async () => {
    const { onAnswer } = setup();
    await user.keyboard("a{Enter}");
    expect(onAnswer).not.toHaveBeenCalled();
  });

  it("does not type - or . when the keypad has no such key", async () => {
    const { onAnswer } = setup();
    await user.keyboard("-.5{Enter}");
    expect(onAnswer).toHaveBeenCalledWith("5");
  });

  it("has a single live region, so each keypress is read once", () => {
    setup();
    expect(screen.getAllByRole("status")).toHaveLength(1);
  });

  // F-2026-12-17-0001: the document-level handler must leave other text fields alone.
  it("leaves keys alone when another field has focus", async () => {
    const { onAnswer, container } = setup();
    const field = document.createElement("input");
    const area = document.createElement("textarea");
    const editable = document.createElement("div");
    editable.setAttribute("contenteditable", "true");
    editable.tabIndex = 0;
    document.body.append(field, area, editable);
    try {
      for (const el of [field, area, editable]) {
        el.focus();
        const down = new KeyboardEvent("keydown", { key: "5", bubbles: true, cancelable: true });
        el.dispatchEvent(down);
        const back = new KeyboardEvent("keydown", { key: "Backspace", bubbles: true, cancelable: true });
        el.dispatchEvent(back);
        const enter = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true });
        el.dispatchEvent(enter);
        expect(down.defaultPrevented, el.tagName).toBe(false);
        expect(back.defaultPrevented, el.tagName).toBe(false);
        expect(enter.defaultPrevented, el.tagName).toBe(false);
      }
      await user.type(field, "42");
      expect(field.value).toBe("42");
      expect(container.querySelector(".kp-val")!.textContent).not.toMatch(/[0-9]/);
      expect(onAnswer).not.toHaveBeenCalled();
    } finally {
      field.remove();
      area.remove();
      editable.remove();
    }
  });

  it("subscribes to the keyboard once, not on every keypress", async () => {
    const add = vi.spyOn(document, "addEventListener");
    try {
      setup();
      await user.keyboard("123");
      expect(add.mock.calls.filter(([type]) => type === "keydown")).toHaveLength(1);
    } finally {
      add.mockRestore();
    }
  });

  it("announces what is left on erase, and says so when the answer is cleared", async () => {
    setup();
    const live = () => screen.getByRole("status").textContent;
    await user.keyboard("12");
    expect(live()).toBe("12");
    await user.keyboard("{Backspace}");
    expect(live()).toBe("1");
    await user.keyboard("{Backspace}");
    expect(live()).toBe("Cleared");
  });

  it("has the cleared words in English and French", () => {
    expect(WORLD_STRINGS_EN["ui.cleared"]).toBeTruthy();
    expect(WORLD_STRINGS_FR["ui.cleared"]).toBeTruthy();
    expect(WORLD_STRINGS_FR["ui.cleared"]).not.toBe(WORLD_STRINGS_EN["ui.cleared"]);
  });

  it("announces cleared when the erase key is tapped too", async () => {
    setup();
    await user.keyboard("7");
    await user.click(screen.getByRole("button", { name: "Erase" }));
    expect(screen.getByRole("status").textContent).toBe("Cleared");
  });
});

describe("number tag keyboard support (BUG-5)", () => {
  const user = userEvent.setup({ delay: null });
  const tag = {
    type: "world-game",
    game: "numbertag",
    layout: "frame",
    things: [{ emoji: "x", name: "Fish" }],
    target: { emoji: "x" },
    words: { mark: "Mark", group: "Pond", tag: "Tag", keys: "Keys", erase: "Erase", check: "Check" },
    skin: (scene as { skin: unknown }).skin,
    ui: { title: "Tags" },
  } as never;

  it("sends the typed number with Enter after a click on a key or an animal", async () => {
    const onAnswer = vi.fn();
    render(<SceneView scene={tag} label="game" outcome="pending" reducedMotion onAnswer={onAnswer} />);
    await user.click(screen.getByRole("button", { name: /Fish/ }));
    await user.click(screen.getByRole("button", { name: "1" }));
    await user.keyboard("4{Enter}");
    expect(onAnswer).toHaveBeenCalledTimes(1);
    expect(onAnswer).toHaveBeenCalledWith("14");
  });
});
