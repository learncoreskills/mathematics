import type { Rng } from "@learncoreskills/activity-kit";

import { ri, type Ask, type Level } from "./common.js";

// Rocket Countdown (counting down to 0, Counting Creek): the child taps Next and says one number lower each time. The
// screen goes dark, then at a surprise moment asks which number the rocket is on. The child answers, counts on down and
// taps Launch at zero. Both the number said and the launch moment are checked, so counting the taps upward fails.
// Tier 1: start 3 to 6. Tier 2: start 7 to 10. Tier 3: start 11 to 20, the screen shows the start number only.

/** The most taps the game takes; past every start, so reaching it tells nothing. */
export const ROCKET_MAX_TAPS = 23;

interface Countdown {
  start: number;
  /** How many taps still show their number before the screen goes dark. */
  lit: number;
  /** The tap after which the rocket asks for its number: always in the dark and before zero. */
  checkAt: number;
  /** The biggest number on the answer pad. */
  top: number;
}

// Drawn from 0..999 and folded, so that neighbouring seeds (whose first draws are close) start from different numbers.
const from = (rng: Rng, lo: number, hi: number): number => lo + (ri(rng, 0, 999) % (hi - lo + 1));

function countdown(rng: Rng, tier: number): Countdown {
  if (tier <= 1) {
    const start = from(rng, 3, 6);
    const lit = Math.floor(start / 2) - 1;
    return { start, lit, checkAt: ri(rng, lit + 1, start - 1), top: 6 };
  }
  if (tier === 2) {
    const start = from(rng, 7, 10);
    return { start, lit: 2, checkAt: ri(rng, 3, start - 1), top: 10 };
  }
  const start = from(rng, 11, 20);
  return { start, lit: 0, checkAt: ri(rng, 3, start - 2), top: 20 };
}

const launchTag = (taps: number, need: number): string => {
  if (taps < need) return taps === need - 1 ? "oneShort" : "early";
  return taps === need + 1 ? "onePast" : "late";
};

export function rocketCount(rng: Rng, l: Level): Ask {
  const { start, lit, checkAt, top } = countdown(rng, l.tier);
  const right = start - checkAt;

  // An answer is "number said>taps at launch". A wrong number is judged by itself: "number said>stop".
  const correctId = `${right}>${start}`;
  const options: Ask["options"] = [];
  const misconception: Record<string, string> = {};
  for (let said = 0; said <= top; said++) {
    if (said === right) continue;
    const id = `${said}>stop`;
    options.push({ id, label: `${said} ✋` });
    misconception[id] = said === checkAt ? "sayForward" : Math.abs(said - right) === 1 ? "sayNear" : "sayFar";
  }
  for (let taps = checkAt; taps <= ROCKET_MAX_TAPS; taps++) {
    const id = `${right}>${taps}`;
    options.push({ id, label: `${right} → ${start - taps}` });
    if (taps !== start) misconception[id] = launchTag(taps, start);
  }

  return {
    game: "rocket",
    payload: {
      start,
      lit,
      checkAt,
      top,
      maxTaps: ROCKET_MAX_TAPS,
      words: {
        next: "§rocket.next",
        launch: "§rocket.launch",
        screen: "§rocket.screen",
        dark: "§rocket.dark",
        beep: "§rocket.beep",
        again: "§rocket.again",
        ask: "§rocket.ask",
        numbers: "§rocket.numbers",
        number: "§rocket.number",
      },
    },
    correctId,
    options,
    prompt: "rocket.zero",
    vars: { n: start },
    title: "ns.rocket",
    misconception,
  };
}
