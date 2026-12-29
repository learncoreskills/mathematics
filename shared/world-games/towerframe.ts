import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { opts, pick, ri, type Ask, type Level } from "./common.js";

// Fill the Frame (numbers to 10 as a full part and an empty part, Blockopolis): a tower front of 10 windows, two floors
// of 5. The child lights or darkens windows, then names the other part with a number card.
// Tier 1 (build): show the number n, then say how many windows are dark.
// Tier 2: the sign names only a part: "5 and k more" (say the number), or "k dark" (say how many are lit).
// Tier 3 (off): every window starts lit; darken some to show 6-9, then finish "n is 5 and _ more. Dark: _".
// The answer is `lit-card` or, on tier 3, `lit-more-dark`.

export type TowerMode = "build" | "more" | "dark" | "off";

type Slip = [parts: number[], tag: string];

const PROMPTS: Record<TowerMode, string> = { build: "towerBuild", more: "towerMore", dark: "towerDark", off: "towerOff" };

/** The sign's number, the right answer and the typical slips of one round, likeliest slips first. */
function roundOf(mode: TowerMode, value: number): { right: number[]; slips: Slip[] } {
  if (mode === "build") {
    const n = value;
    const d = 10 - n;
    return {
      right: [n, d],
      slips: [[[n, n], "gaveLit"], [[n, d + 1], "miscount"], [[n, d - 1], "miscount"], [[n + 1, d - 1], "lit"], [[n - 1, d + 1], "lit"], [[n, d + 2], "miscount"]],
    };
  }
  if (mode === "more") {
    const k = value;
    const n = 5 + k;
    return {
      right: [n, n],
      slips: [[[k, k], "forgotFive"], [[n - 1, n - 1], "lit"], [[n, n - 1], "miscount"], [[n, k], "saidPart"], [[n + 1, n + 1], "lit"], [[n, n + 1], "miscount"]],
    };
  }
  if (mode === "dark") {
    const k = value;
    const n = 10 - k;
    return {
      right: [n, n],
      slips: [[[k, k], "swap"], [[n, k], "gaveDark"], [[n + 1, n + 1], "lit"], [[n, n + 1], "miscount"], [[n - 1, n - 1], "lit"], [[n, n - 1], "miscount"]],
    };
  }
  const n = value;
  const more = n - 5;
  const d = 10 - n;
  return {
    right: [n, more, d],
    slips: [[[n, d, more], "swap"], [[n, n, d], "gaveLit"], [[n, more + 1, d], "more"], [[n, more, d + 1], "miscount"]],
  };
}

export function towerFrame(rng: Rng, l: Level): Ask {
  const mode: TowerMode = l.tier <= 1 ? "build" : l.tier === 2 ? pick(rng, ["more", "dark"] as const) : "off";
  const value = mode === "build" ? ri(rng, 1, 10) : mode === "more" ? ri(rng, 1, 5) : mode === "dark" ? ri(rng, 1, 9) : ri(rng, 6, 9);
  const { right, slips } = roundOf(mode, value);
  const correctId = right.join("-");
  const misconception: Record<string, string> = {};
  for (const [parts, tag] of slips) {
    const id = parts.join("-");
    // At least one window is lit when the child moves on, and every card is 0 to 10.
    const possible = parts[0]! >= 1 && parts.every((p) => p >= 0 && p <= 10);
    if (possible && id !== correctId && misconception[id] === undefined && Object.keys(misconception).length < 4) misconception[id] = tag;
  }
  const word = (key: string): string => `§tower.${key}`;
  return {
    game: "towerframe",
    payload: {
      mode,
      value,
      words: {
        sign: word(`sign.${mode}`),
        frame: word("frame"),
        window: word("window"),
        lit: word("lit"),
        off: word("off"),
        next: word("next"),
        back: word("back"),
        cards: word("cards"),
        blank: word("blank"),
        ask: word(mode === "build" ? "askDark" : "askLit"),
        isFive: word("isFive"),
        moreDark: word("moreDark"),
      },
    },
    correctId,
    options: opts(shuffle(rng, [correctId, ...Object.keys(misconception)])),
    prompt: PROMPTS[mode],
    vars: { n: value },
    title: "pv.towerframe",
    misconception,
  };
}
