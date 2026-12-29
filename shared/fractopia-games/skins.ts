import type { GameSkin } from "../scenes/fractopia/games/types.js";

/** The seven continents of Fractopia, K to G6, in climbing order. */
export const LANDS = ["K", "G1", "G2", "G3", "G4", "G5", "G6"] as const;
export type Land = (typeof LANDS)[number];

interface LandLook {
  /** Two palettes per continent; a country takes one by its mood. */
  palettes: [string, string, string][];
  deco: string[];
  heroes: string[];
  treats: string[];
}

const LOOKS: Record<Land, LandLook> = {
  K: {
    palettes: [["#4f9d3a", "#e4f6d2", "#2c4a1f"], ["#d9822b", "#fff0d6", "#5a3512"]],
    deco: ["🌼", "🍪", "🦋", "🌻", "🐝"],
    heroes: ["🐰", "🐥", "🐑", "🦆"],
    treats: ["🍪", "🥐", "🍞", "🧁"],
  },
  G1: {
    palettes: [["#1d93a8", "#d6f4f8", "#0e3d47"], ["#e2704f", "#ffe3d6", "#5a2a1c"]],
    deco: ["🌊", "🍕", "🐚", "⛱️", "🦀"],
    heroes: ["🦀", "🐬", "🐙", "🦭"],
    treats: ["🍕", "🥪", "🍩", "🫓"],
  },
  G2: {
    palettes: [["#c2762b", "#ffe9cc", "#4f2f10"], ["#6aa84f", "#e7f5dc", "#2d4a1d"]],
    deco: ["🥧", "🌾", "🐄", "🍎", "🚜"],
    heroes: ["🐮", "🐴", "🐖", "🐔"],
    treats: ["🥧", "🍎", "🧀", "🍯"],
  },
  G3: {
    palettes: [["#d4503a", "#ffddd2", "#5a1e14"], ["#b8651f", "#ffe3c2", "#4a2a0c"]],
    deco: ["🧁", "🏜️", "🌵", "🎈", "🍓"],
    heroes: ["🦎", "🦊", "🐪", "🦅"],
    treats: ["🧁", "🍓", "🍰", "🍮"],
  },
  G4: {
    palettes: [["#7a5cc7", "#e8defc", "#2e1f5a"], ["#8a6a3b", "#f2e5cc", "#3f2d12"]],
    deco: ["🧇", "⛰️", "🏰", "🥨", "🦙"],
    heroes: ["🦙", "🐻", "🦌", "🐿️"],
    treats: ["🧇", "🥞", "🥨", "🍫"],
  },
  G5: {
    palettes: [["#d6558f", "#ffdcea", "#5a1b38"], ["#4c8bd1", "#dcebfc", "#16324f"]],
    deco: ["🍰", "❄️", "🍨", "🎂", "✨"],
    heroes: ["🐧", "🦄", "🐻‍❄️", "🦩"],
    treats: ["🍰", "🍨", "🎂", "🍧"],
  },
  G6: {
    palettes: [["#c43bd0", "#f6d6f9", "#4d1654"], ["#e0a31a", "#fff0b8", "#5a4207"]],
    deco: ["🍭", "🍬", "🌈", "🍩", "🚀"],
    heroes: ["🦄", "🐲", "🦝", "🦚"],
    treats: ["🍭", "🍬", "🍩", "🍫"],
  },
};

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

/**
 * Every country (activity) of Fractopia wears its continent's colours and scenery, with its own
 * palette, mascot, treat and scenery order picked from its id so neighbours look different.
 */
export function skinFor(land: Land, activityId: string, place: string): GameSkin {
  const look = LOOKS[land];
  const h = hash(activityId);
  const [c1, c2, ink] = look.palettes[h % look.palettes.length]!;
  const start = (h >>> 3) % look.deco.length;
  return {
    land,
    hero: look.heroes[(h >>> 5) % look.heroes.length]!,
    c1,
    c2,
    ink,
    deco: look.deco.map((_, i) => look.deco[(start + i) % look.deco.length]!),
    treat: look.treats[(h >>> 7) % look.treats.length]!,
    place,
  };
}
