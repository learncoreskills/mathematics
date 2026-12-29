import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import type { Ask, Level } from "./common.js";

// Fill the Ten Tray (K): a treasure tray takes ten coins. Some are in it; the child finds the partner that makes 10.
// Tier 1: the tray is open, the child puts coins in until it is full, the lid shuts and they say how many they put in.
// Tier 2: the child sees the tray (coins anywhere in it), shuts the lid, then drops the partner in unseen.
// Tier 3: the tray is never seen, only the number on its lid; the child drops the partner in.
// In tiers 2 and 3 nothing shows how many have been dropped: the child stops at the partner. Answer: the partner.

/** Coins already in the tray, per tier. */
export const TRAY_START = [
  [4, 8],
  [2, 8],
  [1, 9],
] as const;

/** The most coins the slot takes: more than any partner, so going past 10 is possible. */
export const TRAY_DROPS = 12;

const MODES = ["fill", "dark", "lid"] as const;

function slip(n: number, start: number): string {
  if (n === start) return "same";
  if (n === 10) return "all";
  return n < 10 - start ? "less" : "more";
}

export function tenTray(rng: Rng, l: Level): Ask {
  const tier = Math.min(3, Math.max(1, l.tier));
  const [lo, hi] = TRAY_START[tier - 1]!;
  const span = hi - lo + 1;
  // Cut into slices so that neighbouring seeds, such as 1 and 2, roll different numbers.
  const start = lo + (Math.floor(rng() * span * 7) % span);
  const mode = MODES[tier - 1]!;
  const places = Array.from({ length: 10 }, (_, i) => i);
  const correctId = String(10 - start);
  const options = Array.from({ length: TRAY_DROPS }, (_, i) => ({ id: String(i + 1), label: String(i + 1) }));
  const word = (key: string): string => `§tt.${key}`;
  return {
    game: "tentray",
    payload: {
      mode,
      start,
      // The places that hold a coin at first: in rows of five (tier 1) or anywhere in the tray.
      filled: mode === "dark" ? shuffle(rng, places).slice(0, start) : places.slice(0, start),
      drops: TRAY_DROPS,
      words: {
        tray: word("tray"),
        place: word("place"),
        coin: word("coin"),
        empty: word("empty"),
        lid: word("lid"),
        spare: word("spare"),
        shut: word("shut"),
        done: word("done"),
        again: word("again"),
        say: word("say"),
        clink: word("clink"),
        how: word(`how.${mode}`),
        look: word("how.look"),
        ask: word("ask"),
        and: word("and"),
        make: word("make"),
      },
    },
    correctId,
    options,
    prompt: `tentray.${mode}`,
    vars: { a: start },
    title: "op.tentray",
    misconception: Object.fromEntries(options.filter((o) => o.id !== correctId).map((o) => [o.id, slip(Number(o.id), start)])),
  };
}
