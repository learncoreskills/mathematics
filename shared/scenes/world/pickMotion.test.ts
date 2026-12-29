import { describe, expect, it } from "vitest";

import { PICK_CSS } from "./ChoiceGames.js";

/**
 * WCAG 2.2.2 / 2.5.8: the floating answer buttons must hold still while the child aims (hover, keyboard focus,
 * pointer-down), so the target does not move away under the pointer.
 */
describe("PickGame float animation", () => {
  const rules = PICK_CSS.split("\n").filter((l) => l.startsWith(".fg--w-pick .pk"));

  it.each([":hover", ":focus-visible", ":active"])("pauses the float on %s", (state) => {
    const rule = rules.find((l) => l.includes(`.pk${state}`) && /animation-play-state:\s*paused/.test(l));
    expect(rule, `no rule pausing the float on ${state}`).toBeDefined();
    // the hit (pop) animation must keep running, so the pause rule excludes it
    expect(rule).toContain(":not(.hit)");
  });
});
