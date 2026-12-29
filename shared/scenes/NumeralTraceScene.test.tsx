import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { numeralCheckpoints, numeralTraceMatches } from "../numerals/numeralStrokes.js";
import type { NumeralTraceScene as TraceData } from "./types.js";

import { keyParityGaps, keysWithPrefix } from "@web-i18n/keyParity.js";
import { NumeralTile } from "../numerals/NumeralTile.js";
import { SceneView } from "@learncoreskills/activity-ui";
import "../registerScenes.js";
import { traceFlaw } from "./NumeralTraceScene.js";

const scene = (text: string): TraceData => ({ type: "numeral-trace", text });

function renderScene(text: string, reducedMotion = true) {
  const onAnswer = vi.fn();
  const utils = render(<SceneView scene={scene(text)} label="Trace the number" outcome="pending" reducedMotion={reducedMotion} onAnswer={onAnswer} />);
  const dots = () => Array.from(utils.container.querySelectorAll<HTMLButtonElement>(".nt-dot"));
  return { ...utils, onAnswer, dots };
}

describe("numeral-trace scene (F3)", () => {
  it("draws one named, >=44px dot per checkpoint and numbers the stroke starts", () => {
    const { dots } = renderScene("4");
    expect(dots()).toHaveLength(numeralCheckpoints("4").length);
    for (const d of dots()) {
      expect(d).toHaveAccessibleName();
      expect(d.className).toContain("sk-target");
    }
    expect(screen.getByRole("button", { name: "Start dot 1" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Start dot 2" })).toBeInTheDocument();
  });

  it("submits the full ordered trace once, tapping or from the keyboard", async () => {
    const user = userEvent.setup();
    const { dots, onAnswer } = renderScene("7");
    dots()[0]!.focus();
    await user.keyboard("{Enter}");
    for (const d of dots().slice(1)) await user.click(d);
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith(numeralCheckpoints("7").map((c) => c.id).join(","));
    expect(numeralTraceMatches(onAnswer.mock.calls[0]![0] as string, "7")).toBe(true);
    expect(dots().every((d) => d.disabled)).toBe(true);
  });

  it("submits at once on an out-of-order tap, shows the ghost with numbers and a kind hint", async () => {
    const user = userEvent.setup();
    const { dots, onAnswer, container } = renderScene("4");
    await user.click(dots()[0]!);
    await user.click(dots()[2]!);
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith("c1,c3");
    expect(numeralTraceMatches("c1,c3", "4")).toBe(false);
    expect(container.querySelector(".nt-path--ghost")).not.toBeNull();
    expect(container.querySelector(".nt-flaw")).toHaveTextContent("Follow the dots in order.");
    expect(dots()[2]).toHaveTextContent("3");
  });

  it("tells a missed stroke start apart from a missed point", () => {
    expect(traceFlaw(true)).toBe("scene.numeral-trace.newStroke");
    expect(traceFlaw(false)).toBe("scene.numeral-trace.order");
  });

  it("traces two-digit numerals 10-20 digit by digit", () => {
    const { dots } = renderScene("12");
    expect(dots()).toHaveLength(numeralCheckpoints("1").length + numeralCheckpoints("2").length);
  });

  it("has en and fr text", () => {
    const gaps = keyParityGaps(keysWithPrefix("scene.numeral-trace."));
    expect(gaps.en).toEqual([]);
    expect(gaps.fr).toEqual([]);
  });
});

describe("NumeralTile (mirrored glyph tile)", () => {
  it("draws the same strokes, mirrored on request, with an optional name", () => {
    const { container, rerender } = render(<NumeralTile text="3" label="Three" />);
    const plain = container.querySelectorAll("polyline").length;
    expect(screen.getByRole("img", { name: "Three" })).toBeInTheDocument();
    expect(container.querySelector("svg")).toHaveAttribute("data-mirrored", "false");
    rerender(<NumeralTile text="3" mirrored />);
    expect(container.querySelector("svg")).toHaveAttribute("data-mirrored", "true");
    expect(container.querySelector("g")!.getAttribute("transform")).toContain("scale(-1 1)");
    expect(container.querySelectorAll("polyline")).toHaveLength(plain);
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });
});
