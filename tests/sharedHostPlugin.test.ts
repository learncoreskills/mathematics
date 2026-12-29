import { describe, expect, it } from "vitest";

import { sharedHost } from "../scripts/sharedHostPlugin.js";

type Hook = (id: string) => string | undefined;

describe("sharedHost", () => {
  const plugin = sharedHost();
  const resolveId = plugin.resolveId as unknown as Hook;
  const load = plugin.load as unknown as Hook;

  it("sends React, the JSX runtimes and activity-ui to the host modules, and leaves the rest alone", () => {
    expect(resolveId("react")).toBe("\0host:react");
    expect(resolveId("react/jsx-runtime")).toBe("\0host:jsx");
    expect(resolveId("react/jsx-dev-runtime")).toBe("\0host:jsx");
    expect(resolveId("@learncoreskills/activity-ui")).toBe("\0host:ui");
    expect(resolveId("\0host:jsx")).toBe("\0host:jsx");
    expect(resolveId("@learncoreskills/activity-kit")).toBeUndefined();
  });

  it("re-exports the host's copies instead of bundling them", () => {
    expect(load("\0host:react")).toContain("export const useState = (...a) => globalThis.__lcsHost?.react?.useState?.(...a);");
    expect(load("\0host:jsx")).toContain("export const jsxs");
    const ui = load("\0host:ui")!;
    // Components become elements, plain functions are called through.
    expect(ui).toMatch(/export const [A-Z]\w* = \(props\) => jsx\(/);
    expect(ui).toMatch(/export const [a-z]\w* = \(\.\.\.a\) => /);
    expect(load("nothing")).toBeUndefined();
  });
});
