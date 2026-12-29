import { describe, expect, it } from "vitest";

import { groupByTopic, UNLISTED_KEY } from "../playground/src/grouping.js";
import type { DiscoveredActivity } from "../src/discoverCore.js";

const act = (id: string): DiscoveredActivity => ({ folder: id, id, status: "valid", problems: [] });

describe("playground grouping", () => {
  it("puts everything in Unlisted without a catalogue", () => {
    const groups = groupByTopic([act("a"), act("b")], undefined, []);
    expect(groups.map((g) => [g.key, g.activities.length])).toEqual([[UNLISTED_KEY, 2]]);
  });

  it("groups by the topic of the first skill listing the activity, in topic order, with fr titles", () => {
    const subject = {
      topics: [
        { code: "OP", order: 2, title: { en: "Operations", fr: "Opérations" } },
        { code: "NS", order: 1, title: { en: "Number sense" } },
        { code: "PV", order: 3 },
      ],
    };
    const levels = [
      { skills: [{ topic: "OP", activities: [{ activity: "a" }] }, { topic: "NS", activities: [{ activity: "a" }, { activity: "b" }] }] },
      { skills: [{ topic: "ZZ", activities: [{ activity: "c" }] }, { topic: "NS" }] },
      {},
    ];
    const fr = groupByTopic([act("a"), act("b"), act("c"), act("d")], subject, levels, "fr");
    expect(fr.map((g) => [g.title, g.activities.map((x) => x.id)])).toEqual([
      ["Number sense", ["b"]],
      ["Opérations", ["a"]],
      ["Unlisted", ["c", "d"]],
    ]);
    expect(groupByTopic([], subject, levels)).toEqual([]);
  });

  it("falls back to the topic code when a topic has no title", () => {
    const groups = groupByTopic([act("a")], { topics: [{ code: "PV" }] }, [{ skills: [{ topic: "PV", activities: [{ activity: "a" }] }] }]);
    expect(groups[0]!.title).toBe("PV");
  });
});
