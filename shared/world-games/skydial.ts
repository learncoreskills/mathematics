import type { Rng } from "@learncoreskills/activity-kit";

import { byTier, opts, pick, type Ask, type Level } from "./common.js";

// Turn the Sky Dial: for each activity card, turn the sky to the part of the day when it happens.
// Tier 1: day or night. Tier 2: morning or evening (both have a low sun). Tier 3: morning, midday, evening, night.

export type SkyPart = "morning" | "day" | "evening" | "night";

export interface SkyEvent {
  id: string;
  pic: string;
}

const ev = (id: string, pic: string): SkyEvent => ({ id, pic });

const WAKE = ev("wake", "🥱");
const BREAKFAST = ev("breakfast", "🥣");
const ROOSTER = ev("rooster", "🐓");
const BUS = ev("bus", "🚌");
const CURTAINS = ev("curtains", "🪟");
const LUNCH = ev("lunch", "🥪");
const PLAY = ev("play", "⚽");
const HANDS = ev("hands", "🧼");
const LUNCHBOX = ev("lunchbox", "🍱");
const DISHES = ev("dishes", "🍽️");
const RECESS = ev("recess", "🛝");
const SUPPER = ev("supper", "🍝");
const PYJAMAS = ev("pyjamas", "🧒🛏️"); // the screen draws its own picture: a child in pyjamas beside a bed
const HOME = ev("home", "🏠");
const STORY = ev("story", "📖");
const LIGHTS = ev("lights", "💡");
const SLEEP = ev("sleep", "🛌");
const DREAM = ev("dream", "💭");
const OWL = ev("owl", "🦉");
const BATS = ev("bats", "🦇");
const SCOPE = ev("scope", "🔭");

/** What can happen at each setting, per tier. An event sits in one setting only, so every card has one answer. */
export const SKY_POOLS: Record<1 | 2 | 3, Partial<Record<SkyPart, SkyEvent[]>>> = {
  1: { day: [BREAKFAST, BUS, LUNCH, PLAY, RECESS], night: [SLEEP, DREAM, OWL, BATS, SCOPE] },
  2: { morning: [WAKE, BREAKFAST, ROOSTER, BUS, CURTAINS], evening: [SUPPER, PYJAMAS, STORY, LIGHTS] },
  3: { morning: [WAKE, BREAKFAST, ROOSTER, BUS, CURTAINS], day: [LUNCH, HANDS, LUNCHBOX], evening: [SUPPER, DISHES, HOME], night: [SLEEP, DREAM, OWL] },
};

const FLIP: Record<SkyPart, SkyPart> = { morning: "evening", evening: "morning", day: "night", night: "day" };

export function skyDial(rng: Rng, l: Level): Ask {
  const tier = byTier<1 | 2 | 3>(l.tier, 1, 2, 3);
  const pools = SKY_POOLS[tier];
  const parts = Object.keys(pools) as SkyPart[];
  const count = byTier(tier, 3, 4, 5);
  // Each card's setting is drawn on its own (repeats in a row and uneven counts happen); redraw until every setting is used.
  let wanted: SkyPart[];
  do wanted = Array.from({ length: count }, () => pick(rng, parts));
  while (new Set(wanted).size < parts.length);
  const used = new Set<string>();
  const cards = wanted.map((part) => {
    const event = pick(rng, pools[part]!.filter((e) => !used.has(e.id)));
    used.add(event.id);
    return { ...event, part };
  });
  const right = cards.map((c) => c.part);
  const correct = right.join(",");

  const flipped = right.map((p) => FLIP[p]).join(",");
  const misconception: Record<string, string> = { [flipped]: "flip" };
  for (const [i, part] of right.entries()) {
    for (const other of parts) {
      if (other === part) continue;
      misconception[right.map((p, j) => (j === i ? other : p)).join(",")] = part;
    }
  }

  const name = (p: SkyPart): string => (tier === 3 && p === "day" ? "§sd.midday" : `§sd.${p}`);
  return {
    game: "skydial",
    payload: {
      cards: cards.map((c) => ({ id: c.id, pic: c.pic, text: `§sd.ev.${c.id}` })),
      settings: parts.map((p) => ({ id: p, name: name(p) })),
      words: Object.fromEntries(["lang", "card", "dial", "left", "right", "set", "back", "hear", "closed", "done"].map((k) => [k, k === "lang" ? "§sd.lang" : `§sd.w.${k}`])),
    },
    correctId: correct,
    options: opts([correct, ...Object.keys(misconception)]),
    prompt: tier === 1 ? "skyDialDay" : tier === 2 ? "skyDialSun" : "skyDialAll",
    vars: {},
    misconception,
    title: "tim.skydial",
  };
}
