import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, type Ask, type Level } from "./common.js";

// Count the Cubes (length in units, Metrovia): identical cubes already lie end to end on the quay, with no gap and no
// overlap, and the row is longer than the thing measured. Only the cubes beside the thing count. Tier 1: the thing
// starts at the first cube and dashed lines mark its ends. Tier 2: it starts further along, with no lines. Tier 3: two
// things share one row, one above and one below. All places are counted in cubes from the left end of the row.

export const CUBE_THINGS = ["pencil", "oar", "rope", "plank", "eel"] as const;
export type CubeThingKey = (typeof CUBE_THINGS)[number];

export interface CubeThing {
  id: CubeThingKey;
  name: string;
  /** The words "beside the pencil", said for each cube that lies along it. */
  by: string;
  start: number;
  len: number;
}

/** The longest row, and the highest number tag. */
export const CUBE_MAX = 12;

function layout(rng: Rng, tier: number): { row: number; spans: { start: number; len: number }[] } {
  if (tier <= 1) {
    const len = ri(rng, 2, 6);
    return { row: len + ri(rng, 1, 3), spans: [{ start: 0, len }] };
  }
  if (tier === 2) {
    const start = ri(rng, 1, 3);
    const len = ri(rng, 4, 8);
    return { row: start + len + ri(rng, 1, Math.min(2, CUBE_MAX - start - len)), spans: [{ start, len }] };
  }
  const len = ri(rng, 4, 10);
  const other = pick(rng, [3, 4, 5, 6, 7, 8, 9, 10].filter((n) => Math.abs(n - len) >= 2));
  const asked = { start: ri(rng, 1, Math.min(3, CUBE_MAX - 1 - len)), len };
  const second = { start: ri(rng, 0, Math.min(3, CUBE_MAX - 1 - other)), len: other };
  const end = Math.max(asked.start + asked.len, second.start + second.len);
  return { row: end + 1, spans: [asked, second] };
}

export function cubeCount(rng: Rng, l: Level): Ask {
  const { row, spans } = layout(rng, l.tier);
  const keys = shuffle(rng, [...CUBE_THINGS]);
  const things = spans.map((s, i): CubeThing => {
    const id = keys[i]!;
    return { id, name: `§cc.name.${id}`, by: `§cc.by.${id}`, ...s };
  });
  const [asked, other] = things as [CubeThing, CubeThing | undefined];
  const correctId = String(asked.len);

  const options = Array.from({ length: CUBE_MAX }, (_, i) => ({ id: String(i + 1), label: String(i + 1) }));
  const misconception: Record<string, string> = {};
  for (let n = 1; n <= CUBE_MAX; n++) {
    if (n === asked.len) continue;
    misconception[String(n)] =
      n === other?.len
        ? "other"
        : n === row
          ? "all"
          : asked.start > 0 && n === asked.start + asked.len
            ? "from-first"
            : n > asked.len
              ? "more"
              : "less";
  }

  return {
    game: "cubecount",
    payload: {
      row,
      // Drawn order (above the row, then below) is shuffled, so the thing asked about has no fixed place.
      things: shuffle(rng, things),
      guides: byTier(l.tier, true, false, false),
      tags: CUBE_MAX,
      words: { quay: "§cc.quay", cube: "§cc.cube", off: "§cc.off", tags: "§cc.tags", tag: "§cc.tag" },
    },
    correctId,
    options,
    prompt: `cubecount.${asked.id}`,
    vars: {},
    title: "mea.cubecount",
    misconception,
  };
}
