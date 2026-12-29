import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, pick, ri, type Ask, type Level } from "./common.js";

// Catch the Week Song: the child recites the week by catching, one at a time, the note with the next day.
// Every question runs from a first day (already sung) through the six days that follow it.
// Tier 1: the song starts on Monday or Sunday; two notes fall each time.
// Tier 2: it starts in mid-week and runs over the end of the week; three notes, one of them already sung.
// Tier 3: caught days hide, so the child keeps the place in the song; four notes, both near neighbours.
// Days: 0 = Monday ... 6 = Sunday (the shared `day.N` words). Answer: the six day ids, `|`-joined. A wrong
// answer is cut at the first wrong note (the scene does the same), so each one names a single slip.

const FRIENDS = ["🐪", "🦊", "🦎", "🦉"];
const WORDS = ["how", "first", "line", "gap", "hidden", "sky", "hear", "caught", "lang"];
const STEPS = [1, 2, 3, 4, 5, 6];

/** The notes beside the right one at `step`, as places in the song (0 = the first day, 6 = the last). */
function others(rng: Rng, tier: number, step: number): number[] {
  const sung = Array.from({ length: step }, (_, i) => i);
  const ahead = Array.from({ length: 6 - step }, (_, i) => step + 1 + i);
  if (tier === 1) return [ahead.length > 0 ? pick(rng, ahead) : pick(rng, sung.slice(0, -1))];
  const out = new Set<number>();
  if (tier === 2) {
    out.add(pick(rng, sung));
    if (ahead.length > 0) out.add(pick(rng, ahead.slice(0, 2)));
  } else {
    out.add(step - 1);
    out.add((step + ri(rng, 1, 2)) % 7);
  }
  const rest = shuffle(rng, [0, 1, 2, 3, 4, 5, 6].filter((p) => p !== step && !out.has(p)));
  while (out.size < tier) out.add(rest.pop()!);
  return [...out];
}

export function weekSong(rng: Rng, l: Level): Ask {
  const tier = byTier(l.tier, 1, 2, 3);
  const start = tier === 1 ? pick(rng, [0, 6]) : tier === 2 ? ri(rng, 1, 5) : ri(rng, 1, 6);
  const day = (place: number): number => (start + place) % 7;
  const card = (d: number): { id: string; name: string } => ({ id: String(d), name: `§day.${d}` });
  const song = STEPS.map(day);
  const correct = song.join("|");
  const wrong = new Map<string, string>();
  const waves = STEPS.map((step) => {
    const extra = others(rng, tier, step);
    for (const place of extra) {
      const tag = place > step ? "skip" : place === step - 1 ? "again" : "back";
      wrong.set([...song.slice(0, step - 1), day(place)].join("|"), tag);
    }
    return shuffle(rng, [day(step), ...extra.map(day)]).map(card);
  });
  const label = (id: string): string => id.split("|").map((d) => `§day.${d}`).join(" → ");
  return {
    game: "weeksong",
    payload: {
      start: card(start),
      waves,
      hide: tier === 3,
      friend: pick(rng, FRIENDS),
      words: Object.fromEntries(WORDS.map((k) => [k, `§ws.w.${k}`])),
    },
    correctId: correct,
    options: shuffle(rng, [correct, ...wrong.keys()]).map((id) => ({ id, label: label(id) })),
    prompt: tier === 1 ? "wsStart" : tier === 2 ? "wsRound" : "wsHidden",
    vars: { $day: `day.${start}` },
    misconception: Object.fromEntries(wrong),
    title: "tim.weeksong",
  };
}
