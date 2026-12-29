import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { SceneView } from "@learncoreskills/activity-ui";

import "../../../registerScenes.js";
import { defineFractopiaGame } from "../../../fractopia-games/defineGame.js";
import type { GameSpec } from "../../../fractopia-games/families.js";
import type { Land } from "../../../fractopia-games/skins.js";
import { seedsUpTo } from "../../../testDepth.js";

const MANIFEST = (id: string) => ({ id, version: "1.0.0", interfaceVersion: 1, format: "choice", competencyIds: ["math.fractions.test"], tiers: [1, 2, 3], icon: "🍕" });

function activityOf(spec: GameSpec, land: Land = "G2") {
  return defineFractopiaGame({ manifest: MANIFEST("test-game"), label: { en: "Test", fr: "Test" }, land, spec });
}

/** Plays the first `seeds` questions of a spec through the real scene and checks the scene's answer is accepted. */
async function playAll(spec: GameSpec, solve: (scene: Record<string, unknown>, correct: string) => Promise<void>, land: Land = "G2", seeds = 4, tiers = [1, 2, 3]) {
  const activity = activityOf(spec, land);
  for (const tier of tiers) {
    for (let seed = 1; seed <= seedsUpTo(seeds); seed++) {
      const q = activity.generateQuestion(tier, seed);
      const shown = activity.toPresentation!(q, "en");
      if (shown.presentation.kind !== "choice") throw new Error("expected a choice question");
      const scene = shown.presentation.scene!;
      const onAnswer = vi.fn();
      const { unmount } = render(<SceneView scene={scene} label="game" outcome="pending" reducedMotion onAnswer={onAnswer} />);
      await solve(scene as unknown as Record<string, unknown>, String(shown.correctAnswer));
      expect(onAnswer, `${spec.family} tier ${tier} seed ${seed}`).toHaveBeenCalledTimes(1);
      const given = onAnswer.mock.calls[0]![0] as string;
      expect(activity.validateAnswer(q, given).correct, `${spec.family} tier ${tier} seed ${seed}: sent "${given}", wanted "${String(shown.correctAnswer)}"`).toBe(true);
      unmount();
    }
  }
}

const user = userEvent.setup({ delay: null });
const click = async (name: string | RegExp) => user.click(screen.getByRole("button", { name }));

describe("Fractopia mini-games answer inside the scene", { timeout: 120_000 }, () => {
  it("pizza chef: dress n slices and serve", async () => {
    await playAll({ family: "shade" }, async (scene) => {
      const n = scene["n"] as number;
      const slices = screen.getAllByRole("button", { name: /^Slice \d+$/ });
      for (let i = 0; i < n; i++) await user.click(slices[i]!);
      await click("Serve!");
    });
  });

  it("fair-cut inspector: stamps the verdict", async () => {
    await playAll({ family: "fairCut" }, async (scene, correct) => {
      void scene;
      await click(correct === "fair" ? "Fair" : "Not fair");
    });
  });

  it("frog hop: hops to a pad, or names the pad", async () => {
    await playAll({ family: "hopTo", max: 2 }, async (_scene, correct) => {
      const pads = screen.getAllByRole("button").filter((b) => b.className.includes("pad"));
      await user.click(pads[Number(correct)]!);
      await click("Go!");
    });
    await playAll({ family: "readLine" }, async (_scene, correct) => {
      await user.click(within(screen.getByRole("group", { name: "Frog Hop" })).getByRole("button", { name: correct }));
    });
  });

  it("cake duel: taps the bigger cake", async () => {
    await playAll({ family: "compare", kind: "any", equal: true, ask: "either" }, async (scene, correct) => {
      const a = scene["a"] as { n: number; d: number };
      const b = scene["b"] as { n: number; d: number };
      if (correct === "eq") await click("They are equal");
      else await click(correct === "a" ? `${a.n}/${a.d}` : `${b.n}/${b.d}`);
    });
  });

  it("treat catch: catches exactly the matching treats", async () => {
    for (const kind of ["eq", "lowest", "half", "whole", "ends"] as const) {
      await playAll({ family: "catch", kind }, async (scene, correct) => {
        const good = new Set(correct.split(","));
        const items = scene["items"] as { id: string; label: string }[];
        const buttons = screen.getAllByRole("button").filter((b) => b.hasAttribute("aria-pressed"));
        for (const [i, it] of items.entries()) if (good.has(it.id)) await user.click(buttons[i]!);
        await click("Done!");
      });
    }
  });

  it("share crew: deals round by round, then serves plates", async () => {
    await playAll({ family: "ofSet" }, async (scene) => {
      const total = scene["total"] as number;
      const take = scene["take"] as number;
      void total;
      await click("Deal them out");
      const plates = screen.getAllByRole("button", { name: /^Plate \d+/ });
      for (let i = 0; i < take; i++) await user.click(plates[i]!);
      await click("Serve!");
    });
  });

  it("order train: hitches the cars in order", async () => {
    await playAll({ family: "order", kind: "unlike" }, async (scene, correct) => {
      const items = scene["items"] as { id: string; label: string }[];
      for (const id of correct.split(",")) {
        const label = items.find((i) => i.id === id)!.label;
        const car = screen.getAllByRole("button").find((b) => b.className.includes("free") && (b.textContent === label || b.textContent === label.replace("/", "")));
        await user.click(car!);
      }
      await click("Go!");
    });
  });

  it("brick builder: lays the right number of bricks", async () => {
    for (const kind of ["eq", "add", "sub", "build"] as const) {
      await playAll({ family: "bricks", kind }, async (_scene, correct) => {
        for (let i = 0; i < Number(correct); i++) await click("Add a brick");
        await click("Lock it in!");
      });
    }
  });

  it("oven: bakes what is dialled", async () => {
    await playAll({ family: "oven", arith: "addSame" }, async (scene, correct) => {
      void scene;
      const [n, d] = correct.split("/").map(Number) as [number, number];
      for (let i = 1; i < n; i++) await click("Top number +");
      for (let i = 2; i < d; i++) await click("Bottom number +");
      await click("Bake!");
    });
  });

  it("balloon pop: pops the answer balloon", async () => {
    await playAll({ family: "nameIt" }, async (_scene, correct) => {
      await user.click(within(screen.getByRole("group", { name: "Balloon Pop" })).getByRole("button", { name: correct }));
    });
  });
});
