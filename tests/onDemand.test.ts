import type { Activity } from "@learncoreskills/activity-kit";
import { describe, expect, it, vi } from "vitest";

import { onDemand, type IslandCard } from "../src/onDemand.js";

const card = (id: string, island: string, format: "choice" | "game" = "choice"): IslandCard => ({
  island,
  manifest: { id, version: "1.0.0", interfaceVersion: 1, format, competencyIds: ["c"], tiers: [1], icon: "x" },
  en: { label: id },
  fr: { label: id },
});
const activity = (id: string) => ({ id }) as Activity;
const DATA = [card("add", "ops"), card("take", "ops"), card("read", "time"), card("station", "time", "game")];
const islands: Record<string, Activity[]> = { ops: [activity("add"), activity("take")], time: [activity("read")] };

describe("onDemand", () => {
  it("loads an island once, for all its activities, and says nothing when there is nothing to load", async () => {
    const load = vi.fn((island: string) => Promise.resolve(islands[island]!));
    const { cards, prepare } = onDemand(DATA, load);
    const code = (id: string) => cards.find((c) => c.manifest.id === id)!.code();
    expect(() => code("add")).toThrow(/not loaded/);

    await Promise.all([prepare(["add"]), prepare(["take", "add"])]);
    expect(load.mock.calls).toEqual([["ops", 0]]);
    expect(code("take").id).toBe("take");
    expect(() => code("read")).toThrow(/not loaded/);
    expect(prepare(["add", "take"])).toBeUndefined();
    expect(prepare([])).toBeUndefined();
  });

  it("has nothing to load for a standalone game or an unknown activity", () => {
    const load = vi.fn();
    expect(onDemand(DATA, load).prepare(["station", "nope"])).toBeUndefined();
    expect(load).not.toHaveBeenCalled();
  });

  it("can be asked again after a failed download, with a new attempt number", async () => {
    const load = vi.fn((island: string, attempt: number) => (attempt === 0 ? Promise.reject(new Error("offline")) : Promise.resolve(islands[island]!)));
    const { cards, prepare } = onDemand(DATA, load);
    await expect(prepare(["read"])).rejects.toThrow("offline");
    await prepare(["read"]);
    expect(load.mock.calls).toEqual([["time", 0], ["time", 1]]);
    expect(cards[2]!.code().id).toBe("read");
  });
});
