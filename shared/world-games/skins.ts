import type { WorldSkin } from "../scenes/world/types.js";

/** The seven continents of every world, K to G6, in climbing order. */
export const LANDS = ["K", "G1", "G2", "G3", "G4", "G5", "G6"] as const;
export type Land = (typeof LANDS)[number];

export type WorldId = "ns" | "tim" | "mon" | "pv" | "nt" | "op" | "rp" | "prb" | "fl" | "alg" | "mea" | "geo" | "pos" | "dat" | "psr";

interface LandLook {
  /** Two palettes per continent: [main, soft, ink]. A country takes one by its mood. */
  palettes: [string, string, string][];
  deco: string[];
  heroes: string[];
  props: string[];
}

interface WorldLook {
  styles: WorldSkin["style"][];
  vehicles: string[];
  lands: Record<Land, LandLook>;
}

const p = (a: string, b: string, c: string): [string, string, string] => [a, b, c];
const e = (text: string): string[] => text.split(" ");

/** Numeria: rivers, bridges and mountains that are number lines. */
const NUMERIA: WorldLook = {
  styles: ["bubble", "balloon", "sign"],
  vehicles: ["🚂", "🛶", "🚀"],
  lands: {
    K: { palettes: [p("#3f9a58", "#dcf5e1", "#1c4a2b"), p("#2f86c9", "#d8ecfb", "#143e61")], deco: e("🌱 🐞 🍃 🌼 🦆"), heroes: e("🦉 🐥 🐞 🦆"), props: e("🍎 🐟 🌰 🍄") },
    G1: { palettes: [p("#8a6a3b", "#f1e4cc", "#3f2d12"), p("#2f9aa8", "#d6f3f6", "#0e414a")], deco: e("🌉 🪵 🐟 🪨 🌿"), heroes: e("🦫 🐸 🦦 🦉"), props: e("🐟 🪵 🌰 🍀") },
    G2: { palettes: [p("#5a8f2f", "#e3f3d0", "#27420f"), p("#c07a2a", "#fbe8cc", "#53320e")], deco: e("⛰️ 🌲 🦌 🌄 🦅"), heroes: e("🦌 🐻 🦉 🐐"), props: e("⭐ 🪙 🌲 🍂") },
    G3: { palettes: [p("#3b7bd6", "#d9e8fb", "#142f5a"), p("#5d62d1", "#e0e1fa", "#23265e")], deco: e("💧 🌈 🏞️ 🦆 ☁️"), heroes: e("🦆 🐬 🦉 🐢"), props: e("💧 ⭐ 🐠 🌈") },
    G4: { palettes: [p("#c9692a", "#fbe0cc", "#552611"), p("#a9532d", "#f6dccd", "#47200f")], deco: e("🏜️ 🌵 🦎 ☀️ 🐪"), heroes: e("🐪 🦎 🦊 🦅"), props: e("🌵 ⭐ 🏺 🧭") },
    G5: { palettes: [p("#3a6fb0", "#dae6f5", "#13304f"), p("#4d8f93", "#d8eeef", "#173f42")], deco: e("🌊 🧊 🐧 ❄️ 🌡️"), heroes: e("🐧 🐻‍❄️ 🦭 🐋"), props: e("🧊 ❄️ ⭐ 🐟") },
    G6: { palettes: [p("#7a4fd1", "#e6dcfa", "#2b1659"), p("#d1559a", "#fadcec", "#5a1840")], deco: e("♾️ ⭐ 🌌 🌉 🪐"), heroes: e("🦉 🦄 🐙 🦋"), props: e("♾️ ⭐ 🪐 🔮") },
  },
};

/** Chronia: clock towers, calendars and sundials. */
const CHRONIA: WorldLook = {
  styles: ["bell", "bubble", "sign"],
  vehicles: ["🚂", "🚌", "🐢"],
  lands: {
    K: { palettes: [p("#e0a31a", "#fff0c4", "#5a4207"), p("#5b5fe0", "#dcdcfb", "#23255e")], deco: e("🌅 🌙 ⭐ ☀️ 🐓"), heroes: e("🐓 🐢 🦉 🐇"), props: e("☀️ 🌙 ⭐ 🌅") },
    G1: { palettes: [p("#e0702a", "#fde0cb", "#5a2a0e"), p("#3aa07a", "#d6f3e8", "#124a36")], deco: e("🍊 🕐 🌳 🐝 🍃"), heroes: e("🐢 🐝 🐿️ 🦔"), props: e("🕐 🍊 🍎 🌳") },
    G2: { palettes: [p("#8a5ad1", "#e8dcfa", "#33195e"), p("#4f9bd6", "#d9eaf8", "#163a5a")], deco: e("🕒 ⛏️ 🪨 🦇 🕰️"), heroes: e("🦇 🐢 🦉 🐭"), props: e("🕒 🪨 ⛏️ 💎") },
    G3: { palettes: [p("#d6558f", "#fadcea", "#5a1b38"), p("#2f8f8f", "#d3efef", "#124040")], deco: e("📅 🏔️ 🦅 🌞 🍂"), heroes: e("🦅 🐢 🦊 🐻"), props: e("📅 🌞 🍂 🕰️") },
    G4: { palettes: [p("#5a78a8", "#dbe4f2", "#1e2f4a"), p("#9b6a3a", "#f1e2cf", "#472f13")], deco: e("🚉 🌫️ ⛰️ 🚂 🕰️"), heroes: e("🦫 🐢 🦌 🦉"), props: e("🚂 🕰️ 🎫 ⏰") },
    G5: { palettes: [p("#2f6fd1", "#d9e6fa", "#102f5e"), p("#4a8f5e", "#d9eddd", "#1a4025")], deco: e("⌛ 🚆 🌍 ⏳ 🧭"), heroes: e("🐢 🦅 🐋 🦉"), props: e("⌛ 🚆 🌍 ⏰") },
    G6: { palettes: [p("#6a4fd1", "#e3dcfa", "#251659"), p("#d1553a", "#fadcd5", "#5a1d10")], deco: e("🌍 🌎 🌏 🕰️ 🛰️"), heroes: e("🛰️ 🐢 🦉 🦅"), props: e("🌍 🛰️ ⏰ 🌐") },
  },
};

/** Mintopia: markets, tills and treasure coins. */
const MINTOPIA: WorldLook = {
  styles: ["coin", "sign", "bubble"],
  vehicles: ["🛒", "🚚", "🐿️"],
  lands: {
    K: { palettes: [p("#d6a017", "#fff1bd", "#5a4300"), p("#e0702a", "#fde3cf", "#5a2a0e")], deco: e("🪙 🍎 🧺 🌻 🐝"), heroes: e("🐿️ 🐰 🐥 🐑"), props: e("🪙 🍎 🧸 🍪") },
    G1: { palettes: [p("#2f9a6a", "#d6f3e5", "#124a32"), p("#d6a017", "#fff1bd", "#5a4300")], deco: e("🏪 🪙 🛍️ 🌞 🐚"), heroes: e("🦀 🐿️ 🐬 🦜"), props: e("🪙 🧸 🍬 ⚽") },
    G2: { palettes: [p("#7a5a2f", "#f1e5d0", "#3a2a12"), p("#2f86c9", "#d8ecfb", "#143e61")], deco: e("🌲 🍄 💰 🏮 🦉"), heroes: e("🦉 🦊 🐿️ 🦌"), props: e("💰 🍄 🍯 🧺") },
    G3: { palettes: [p("#8a5ad1", "#e8dcfa", "#33195e"), p("#d6558f", "#fadcea", "#5a1b38")], deco: e("💎 🪙 ⛏️ 🌈 🦎"), heroes: e("🦎 🦊 🦅 🐿️"), props: e("💵 💎 🪙 🛍️") },
    G4: { palettes: [p("#5a78a8", "#dbe4f2", "#1e2f4a"), p("#c9692a", "#fbe0cc", "#552611")], deco: e("🏪 ☁️ 🛒 🧾 🦙"), heroes: e("🦙 🐿️ 🦌 🐻"), props: e("🧾 🛒 💵 🎁") },
    G5: { palettes: [p("#2f6fd1", "#d9e6fa", "#102f5e"), p("#3a9a58", "#dcf5e1", "#1c4a2b")], deco: e("🏔️ 🏷️ ⚡ 🛍️ 🦅"), heroes: e("🦅 🐻 🐿️ 🦌"), props: e("🏷️ 🧾 💶 🛍️") },
    G6: { palettes: [p("#c43bd0", "#f6d6f9", "#4d1654"), p("#e0a31a", "#fff0b8", "#5a4207")], deco: e("📈 💰 🏦 💎 ⭐"), heroes: e("🦄 🐿️ 🦚 🐲"), props: e("📈 💎 🏦 💰") },
  },
};

/** Blockopolis: a city built from ones, tens and hundreds. */
const BLOCKOPOLIS: WorldLook = {
  styles: ["sign", "bubble", "balloon"],
  vehicles: ["🏗️", "🚜", "🚚"],
  lands: {
    K: { palettes: [p("#e08a00", "#ffe6b3", "#5a3500"), p("#3f9a58", "#dcf5e1", "#1c4a2b")], deco: e("🧱 🏗️ 🐻 🌼 🍎"), heroes: e("🐻 🐿️ 🐥 🐰"), props: e("🧱 🍎 ⭐ 🍪") },
    G1: { palettes: [p("#d97a1a", "#fde3c4", "#5a2f08"), p("#2f86c9", "#d8ecfb", "#143e61")], deco: e("🏗️ 🧱 🏠 🚧 🐻"), heroes: e("🐻 🦫 🐿️ 🐶"), props: e("🧱 🏠 ⭐ 🪵") },
    G2: { palettes: [p("#c9692a", "#fbe0cc", "#552611"), p("#7a5a2f", "#f1e5d0", "#3a2a12")], deco: e("🏙️ 🧱 🏗️ 🚧 🦊"), heroes: e("🦊 🐻 🦫 🐕"), props: e("🧱 🏢 🔑 ⭐") },
    G3: { palettes: [p("#5a78a8", "#dbe4f2", "#1e2f4a"), p("#d6558f", "#fadcea", "#5a1b38")], deco: e("🏢 🌆 🧱 🏗️ 🦅"), heroes: e("🦅 🐻 🦊 🦉"), props: e("🏢 🧱 🔑 🪙") },
    G4: { palettes: [p("#7a4fd1", "#e6dcfa", "#2b1659"), p("#3a6fb0", "#dae6f5", "#13304f")], deco: e("🌆 🏙️ 🚇 🌉 🦉"), heroes: e("🦉 🦅 🐻 🦊"), props: e("🌆 🧱 💎 🔑") },
    G5: { palettes: [p("#0f9d8a", "#c7f3ea", "#06433a"), p("#2f9a6a", "#d6f3e5", "#124a32")], deco: e("🔍 🔬 🧱 🌉 🦦"), heroes: e("🦦 🦉 🐻 🐧"), props: e("🔍 🔬 ⭐ 🧪") },
    G6: { palettes: [p("#c43bd0", "#f6d6f9", "#4d1654"), p("#3a6fb0", "#dae6f5", "#13304f")], deco: e("🌌 🪐 🔭 🌆 ✨"), heroes: e("🦉 🦄 🐙 🦋"), props: e("🪐 🔭 ✨ 🌌") },
  },
};

/** Operon Isles: islands joined by plus, minus, times and share ferries. */
const OPERON: WorldLook = {
  styles: ["bubble", "sign", "balloon"],
  vehicles: ["⛵", "🚤", "🛶"],
  lands: {
    K: { palettes: [p("#e5484d", "#ffd9da", "#5a1013"), p("#2f9aa8", "#d6f3f6", "#0e414a")], deco: e("🏝️ 🐚 🌴 ⛵ 🦀"), heroes: e("🐙 🦀 🐠 🐢"), props: e("🐚 ⭐ 🍍 🐠") },
    G1: { palettes: [p("#2f86c9", "#d8ecfb", "#143e61"), p("#e0702a", "#fde3cf", "#5a2a0e")], deco: e("🛶 🌊 🐟 🏝️ ⚓"), heroes: e("🐙 🐬 🦀 🐟"), props: e("🐟 ⚓ 🐚 ⭐") },
    G2: { palettes: [p("#8a5ad1", "#e8dcfa", "#33195e"), p("#3aa07a", "#d6f3e8", "#124a36")], deco: e("🐚 🦀 🌴 🪸 🏝️"), heroes: e("🦀 🐙 🐢 🐠"), props: e("🐚 🪸 💎 ⭐") },
    G3: { palettes: [p("#d6558f", "#fadcea", "#5a1b38"), p("#2f6fd1", "#d9e6fa", "#102f5e")], deco: e("🌊 🐋 ⛵ 🪸 🐠"), heroes: e("🐋 🐙 🐬 🐠"), props: e("🌊 🐠 🪸 ⭐") },
    G4: { palettes: [p("#c9692a", "#fbe0cc", "#552611"), p("#7a5a2f", "#f1e5d0", "#3a2a12")], deco: e("🏜️ 🌵 🐪 ☀️ 🦎"), heroes: e("🐪 🦎 🦀 🐙"), props: e("🌵 ☀️ 🐚 ⭐") },
    G5: { palettes: [p("#2f9aa8", "#d6f3f6", "#0e414a"), p("#5d62d1", "#e0e1fa", "#23265e")], deco: e("🐙 🌊 🪼 🐚 🌴"), heroes: e("🐙 🪼 🐢 🦈"), props: e("🪼 🐚 💎 🌊") },
    G6: { palettes: [p("#e5484d", "#ffd4d6", "#5a1013"), p("#7a4fd1", "#e6dcfa", "#2b1659")], deco: e("🧭 ⛵ 🏝️ 🌋 ⭐"), heroes: e("🐙 🦈 🐋 🦑"), props: e("🧭 ⭐ 💎 🌋") },
  },
};

/** Primoria: crystal caves of pebbles, gems and glowing numbers. */
const PRIMORIA: WorldLook = {
  styles: ["crystal", "bubble", "sign"],
  vehicles: ["⛏️", "🚃", "🦎"],
  lands: {
    K: { palettes: [p("#7c5cff", "#e1d9ff", "#2a1a6b"), p("#3f9a8a", "#d3f0ea", "#12453b")], deco: e("🪨 🕳️ 🐛 ✨ 🍄"), heroes: e("🦎 🐛 🦇 🐭"), props: e("🪨 💎 ✨ 🍄") },
    G1: { palettes: [p("#5b6bd6", "#dde1fa", "#1f2766"), p("#c0703a", "#f7e1cf", "#552a0e")], deco: e("🕳️ 🦇 💎 🔮 🪨"), heroes: e("🦇 🦎 🐭 🦉"), props: e("💎 🔮 🪨 ⭐") },
    G2: { palettes: [p("#2f86c9", "#d8ecfb", "#143e61"), p("#8a5ad1", "#e8dcfa", "#33195e")], deco: e("🦇 🪨 💧 🔦 🕸️"), heroes: e("🦇 🦎 🐢 🕷️"), props: e("💧 💎 🔦 🪨") },
    G3: { palettes: [p("#b07a2a", "#f5e5c7", "#4a300a"), p("#5a78a8", "#dbe4f2", "#1e2f4a")], deco: e("⛏️ 🪙 🚃 💎 🔦"), heroes: e("🦎 🐭 🦇 🐻"), props: e("⛏️ 💎 🪙 🚃") },
    G4: { palettes: [p("#2f9aa8", "#d6f3f6", "#0e414a"), p("#3b7bd6", "#d9e8fb", "#142f5a")], deco: e("💧 🌈 💎 🪨 🦎"), heroes: e("🦎 🐸 🦇 🐟"), props: e("💧 💎 🌈 ⭐") },
    G5: { palettes: [p("#a04fd1", "#efdcfa", "#46195e"), p("#d6558f", "#fadcea", "#5a1b38")], deco: e("🔮 💎 ✨ 🏔️ 🦇"), heroes: e("🦎 🦇 🦉 🐉"), props: e("🔮 💎 ✨ 🌟") },
    G6: { palettes: [p("#c43bd0", "#f6d6f9", "#4d1654"), p("#d1553a", "#fadcd5", "#5a1d10")], deco: e("🌋 🔥 💎 ⚡ 🪐"), heroes: e("🐉 🦎 🦇 🦉"), props: e("🌋 💎 ⚡ 🔥") },
  },
};

/** Proportia: markets and recipes where everything scales. */
const PROPORTIA: WorldLook = {
  styles: ["sign","bubble","coin"],
  vehicles: ["🛒","🚚","🛶"],
  lands: {
    K: { palettes: [p("#0f9d8a", "#c7f3ea", "#06433a"), p("#e0a31a", "#fff0c4", "#5a4207")], deco: e("🥣 🍓 🧁 🌿 🐝"), heroes: e("🦦 🐰 🐥 🐑"), props: e("🥣 🍓 🥕 🍯") },
    G1: { palettes: [p("#2f9a6a", "#d6f3e5", "#124a32"), p("#d6558f", "#fadcea", "#5a1b38")], deco: e("🥣 🍋 🧺 🌼 🦆"), heroes: e("🦦 🐿️ 🐥 🐸"), props: e("🍋 🥣 🍯 🧺") },
    G2: { palettes: [p("#2f86c9", "#d8ecfb", "#143e61"), p("#c9692a", "#fbe0cc", "#552611")], deco: e("🥣 🧪 🍎 🌽 🦉"), heroes: e("🦦 🦊 🦉 🐻"), props: e("🍎 🧪 🌽 🥣") },
    G3: { palettes: [p("#0f9d8a", "#c7f3ea", "#06433a"), p("#3b7bd6", "#d9e8fb", "#142f5a")], deco: e("⚓ 🏷️ 🪙 🌊 🐟"), heroes: e("🦦 🐬 🦀 🐟"), props: e("🏷️ 🪙 🐟 ⚓") },
    G4: { palettes: [p("#d6558f", "#fadcea", "#5a1b38"), p("#8a5ad1", "#e8dcfa", "#33195e")], deco: e("🏷️ 🛍️ 💯 🍊 🧾"), heroes: e("🦦 🦜 🐿️ 🦊"), props: e("🏷️ 💯 🍊 🧾") },
    G5: { palettes: [p("#e0702a", "#fde3cf", "#5a2a0e"), p("#2f9a6a", "#d6f3e5", "#124a32")], deco: e("🥣 ⚖️ 🍳 🥕 🧂"), heroes: e("🦦 🐻 🐧 🦉"), props: e("⚖️ 🥕 🍳 🧂") },
    G6: { palettes: [p("#5d62d1", "#e0e1fa", "#23265e"), p("#0f9d8a", "#c7f3ea", "#06433a")], deco: e("📈 ⚖️ 🔭 🗺️ ✨"), heroes: e("🦦 🦉 🐙 🦋"), props: e("📈 🗺️ ⚖️ ✨") },
  },
};

/** Chancery: a fairground of dice, spinners and lucky bags. */
const CHANCERY: WorldLook = {
  styles: ["balloon","bubble","sign"],
  vehicles: ["🎠","🚂","🎡"],
  lands: {
    K: { palettes: [p("#c43bd0", "#f6d6f9", "#4d1654"), p("#2f9a6a", "#d6f3e5", "#124a32")], deco: e("🎪 🎈 🍀 🎠 🦄"), heroes: e("🦄 🐰 🐥 🐑"), props: e("🍀 🎈 ⭐ 🎟️") },
    G1: { palettes: [p("#e0a31a", "#fff0c4", "#5a4207"), p("#c43bd0", "#f6d6f9", "#4d1654")], deco: e("🎲 🍀 🎪 🌈 🐇"), heroes: e("🦄 🐇 🐿️ 🐥"), props: e("🎲 🍀 🎈 ⭐") },
    G2: { palettes: [p("#2f86c9", "#d8ecfb", "#143e61"), p("#e0702a", "#fde3cf", "#5a2a0e")], deco: e("🎡 🎲 🎈 🎟️ 🦄"), heroes: e("🦄 🦊 🦉 🐻"), props: e("🎲 🎯 🎟️ 🍀") },
    G3: { palettes: [p("#d6558f", "#fadcea", "#5a1b38"), p("#5a78a8", "#dbe4f2", "#1e2f4a")], deco: e("🎲 🏜️ 🎯 🍀 🦎"), heroes: e("🦄 🦎 🐪 🦊"), props: e("🎲 🎯 🍀 ⭐") },
    G4: { palettes: [p("#3a9a58", "#dcf5e1", "#1c4a2b"), p("#c43bd0", "#f6d6f9", "#4d1654")], deco: e("⚖️ 🎯 🌾 🍀 🦄"), heroes: e("🦄 🦌 🐻 🐿️"), props: e("⚖️ 🎯 🍀 🎟️") },
    G5: { palettes: [p("#5d62d1", "#e0e1fa", "#23265e"), p("#d6558f", "#fadcea", "#5a1b38")], deco: e("🌳 🍎 🎲 🔮 🦉"), heroes: e("🦄 🦉 🦊 🐧"), props: e("🎲 🔮 🍀 🎟️") },
    G6: { palettes: [p("#d1553a", "#fadcd5", "#5a1d10"), p("#7a4fd1", "#e6dcfa", "#2b1659")], deco: e("🌲 🎪 🎡 ✨ 🦚"), heroes: e("🦄 🦚 🐉 🦋"), props: e("🎲 🔮 ✨ 🍀") },
  },
};

/** Zoomia: a racing world of speed and streaks. */
const ZOOMIA: WorldLook = {
  styles: ["balloon","bubble","sign"],
  vehicles: ["🏎️","🚀","🐆"],
  lands: {
    K: { palettes: [p("#0aa5c0", "#c4f1f9", "#044d5a"), p("#e0702a", "#fde3cf", "#5a2a0e")], deco: e("🏁 ⚡ 🚀 💨 🐆"), heroes: e("🐆 🐇 🐥 🦊"), props: e("⚡ 🏁 ⭐ 🍎") },
    G1: { palettes: [p("#e5484d", "#ffd9da", "#5a1013"), p("#0aa5c0", "#c4f1f9", "#044d5a")], deco: e("🏁 ⚡ 🔟 💨 🐎"), heroes: e("🐆 🦅 🐇 🐎"), props: e("🔟 ⚡ 🏁 ⭐") },
    G2: { palettes: [p("#5d62d1", "#e0e1fa", "#23265e"), p("#2f9a6a", "#d6f3e5", "#124a32")], deco: e("🌉 ⚡ 🏁 🚤 🐆"), heroes: e("🐆 🦅 🐬 🐎"), props: e("🌉 ⚡ 🏁 ⭐") },
    G3: { palettes: [p("#c9692a", "#fbe0cc", "#552611"), p("#3b7bd6", "#d9e8fb", "#142f5a")], deco: e("✖️ 🏁 ⚡ 🌵 🐆"), heroes: e("🐆 🐪 🦎 🦅"), props: e("✖️ ⚡ 🏁 ⭐") },
    G4: { palettes: [p("#2f9aa8", "#d6f3f6", "#0e414a"), p("#8a5ad1", "#e8dcfa", "#33195e")], deco: e("🧠 🏁 ⚡ 🚦 🐆"), heroes: e("🐆 🦉 🦊 🦅"), props: e("🧠 🚦 🏁 ⭐") },
    G5: { palettes: [p("#d6558f", "#fadcea", "#5a1b38"), p("#3a9a58", "#dcf5e1", "#1c4a2b")], deco: e("💯 🏁 ⚡ 🔧 🐆"), heroes: e("🐆 🦊 🐧 🦅"), props: e("💯 🔧 🏁 ⭐") },
    G6: { palettes: [p("#7a4fd1", "#e6dcfa", "#2b1659"), p("#d1553a", "#fadcd5", "#5a1d10")], deco: e("⚡ 🏁 🚀 🔥 🐆"), heroes: e("🐆 🐉 🦅 🦄"), props: e("🚀 ⚡ 🏁 🔥") },
  },
};

/** Patternia: a land of music, machines and balance. */
const PATTERNIA: WorldLook = {
  styles: ["bubble","sign","bell"],
  vehicles: ["🎹","⚙️","🚂"],
  lands: {
    K: { palettes: [p("#2fa84f", "#cdf3d6", "#0f4a22"), p("#e0a31a", "#fff0c4", "#5a4207")], deco: e("🎵 🥁 🎶 🌿 🐦"), heroes: e("🤖 🐥 🐰 🐑"), props: e("🎵 🥁 ⭐ 🍎") },
    G1: { palettes: [p("#2f86c9", "#d8ecfb", "#143e61"), p("#2fa84f", "#cdf3d6", "#0f4a22")], deco: e("⚖️ 🎵 🌊 🐚 🤖"), heroes: e("🤖 🐙 🦀 🐬"), props: e("⚖️ 🎵 ⭐ 🐚") },
    G2: { palettes: [p("#8a5ad1", "#e8dcfa", "#33195e"), p("#2fa84f", "#cdf3d6", "#0f4a22")], deco: e("🔁 🎹 ⛰️ 🎵 🦅"), heroes: e("🤖 🦅 🐐 🦌"), props: e("🔁 🎹 ⭐ 🎵") },
    G3: { palettes: [p("#e0702a", "#fde3cf", "#5a2a0e"), p("#2f9aa8", "#d6f3f6", "#0e414a")], deco: e("⚙️ 🏭 🔧 🌾 🤖"), heroes: e("🤖 🐮 🐑 🐴"), props: e("⚙️ 🔧 ⭐ 🎵") },
    G4: { palettes: [p("#d6558f", "#fadcea", "#5a1b38"), p("#5d62d1", "#e0e1fa", "#23265e")], deco: e("📦 ❓ ⚙️ ⛰️ 🤖"), heroes: e("🤖 🦉 🐻 🐿️"), props: e("📦 ❓ ⭐ 🔧") },
    G5: { palettes: [p("#0f9d8a", "#c7f3ea", "#06433a"), p("#c9692a", "#fbe0cc", "#552611")], deco: e("✏️ 🔤 🌊 📐 🤖"), heroes: e("🤖 🦦 🐧 🦭"), props: e("✏️ 📐 ⭐ 🔤") },
    G6: { palettes: [p("#7a4fd1", "#e6dcfa", "#2b1659"), p("#2fa84f", "#cdf3d6", "#0f4a22")], deco: e("𝑥 ⚖️ ⛰️ ✨ 🤖"), heroes: e("🤖 🦉 🦄 🐉"), props: e("𝑥 ⚖️ ✨ 🔭") },
  },
};

/** Metrovia: a harbour workshop of rulers, scales and jugs. */
const METROVIA: WorldLook = {
  styles: ["sign","bubble","balloon"],
  vehicles: ["⚓","🚢","🛶"],
  lands: {
    K: { palettes: [p("#1a8fd6", "#cbe8fb", "#0b3d63"), p("#e0a31a", "#fff0c4", "#5a4207")], deco: e("📏 ⚓ 🐘 🌊 🧺"), heroes: e("🐘 🐥 🐰 🐑"), props: e("📏 🧺 ⭐ 🍎") },
    G1: { palettes: [p("#2f9aa8", "#d6f3f6", "#0e414a"), p("#1a8fd6", "#cbe8fb", "#0b3d63")], deco: e("⚖️ 🥛 ⚓ 🌊 🐘"), heroes: e("🐘 🐙 🦀 🐬"), props: e("⚖️ 🥛 ⭐ 🧱") },
    G2: { palettes: [p("#e0702a", "#fde3cf", "#5a2a0e"), p("#1a8fd6", "#cbe8fb", "#0b3d63")], deco: e("📏 🌡️ ⚓ 🌊 🐘"), heroes: e("🐘 🦒 🐻 🦌"), props: e("📏 🌡️ ⭐ 🥛") },
    G3: { palettes: [p("#8a5ad1", "#e8dcfa", "#33195e"), p("#2f9a6a", "#d6f3e5", "#124a32")], deco: e("📐 ⚓ 🚢 🌊 🐘"), heroes: e("🐘 🦭 🐧 🐋"), props: e("📐 ⚓ ⭐ 📏") },
    G4: { palettes: [p("#d6558f", "#fadcea", "#5a1b38"), p("#1a8fd6", "#cbe8fb", "#0b3d63")], deco: e("🟩 📐 ⚓ 🏗️ 🐘"), heroes: e("🐘 🦫 🐻 🐿️"), props: e("🟩 📐 ⭐ 📏") },
    G5: { palettes: [p("#2f6fd1", "#d9e6fa", "#102f5e"), p("#e0702a", "#fde3cf", "#5a2a0e")], deco: e("📦 🧊 ⚓ 🚢 🐘"), heroes: e("🐘 🦭 🐋 🦦"), props: e("📦 🧊 ⭐ 🥛") },
    G6: { palettes: [p("#7a4fd1", "#e6dcfa", "#2b1659"), p("#1a8fd6", "#cbe8fb", "#0b3d63")], deco: e("⭕ 🌀 ⚓ 🚀 🐘"), heroes: e("🐘 🦉 🐙 🦄"), props: e("⭕ 🌀 ✨ 📐") },
  },
};

/** Geomeria: lands of triangles, cubes, mirrors and angles. */
const GEOMERIA: WorldLook = {
  styles: ["crystal","sign","bubble"],
  vehicles: ["📐","🦜","🚂"],
  lands: {
    K: { palettes: [p("#ee7410", "#ffdcbe", "#5e2d04"), p("#2f86c9", "#d8ecfb", "#143e61")], deco: e("🔷 🔺 🟦 🟡 🦜"), heroes: e("🦜 🐥 🐰 🐑"), props: e("🔷 🔺 ⭐ 🟦") },
    G1: { palettes: [p("#2f9a6a", "#d6f3e5", "#124a32"), p("#ee7410", "#ffdcbe", "#5e2d04")], deco: e("🔺 🧊 ⚽ 🔷 🦜"), heroes: e("🦜 🦊 🐻 🦉"), props: e("🔺 🧊 ⭐ 🔷") },
    G2: { palettes: [p("#8a5ad1", "#e8dcfa", "#33195e"), p("#ee7410", "#ffdcbe", "#5e2d04")], deco: e("🪞 🔷 🔺 📐 🦜"), heroes: e("🦜 🦋 🐿️ 🦉"), props: e("🪞 📐 ⭐ 🔷") },
    G3: { palettes: [p("#d6558f", "#fadcea", "#5a1b38"), p("#2f86c9", "#d8ecfb", "#143e61")], deco: e("📐 ⟂ ∥ 🔷 🦜"), heroes: e("🦜 🦅 🦊 🐻"), props: e("📐 🔷 ⭐ 🧊") },
    G4: { palettes: [p("#2f9aa8", "#d6f3f6", "#0e414a"), p("#c9692a", "#fbe0cc", "#552611")], deco: e("📏 📐 🧭 ⭕ 🦜"), heroes: e("🦜 🦉 🦊 🦅"), props: e("📏 🧭 ⭐ 📐") },
    G5: { palettes: [p("#5d62d1", "#e0e1fa", "#23265e"), p("#2f9a6a", "#d6f3e5", "#124a32")], deco: e("🪞 🧊 📦 ⭕ 🦜"), heroes: e("🦜 🦚 🦋 🐙"), props: e("🧊 📦 ⭐ 🪞") },
    G6: { palettes: [p("#c43bd0", "#f6d6f9", "#4d1654"), p("#7a4fd1", "#e6dcfa", "#2b1659")], deco: e("📐 🔺 ✨ 🧭 🦜"), heroes: e("🦜 🦉 🦄 🐉"), props: e("📐 🧭 ✨ 🔺") },
  },
};

/** Wayfinder Reach: maps, compasses and robot routes. */
const WAYFINDER: WorldLook = {
  styles: ["sign","bubble","balloon"],
  vehicles: ["🧭","🤖","🚂"],
  lands: {
    K: { palettes: [p("#0f9e6e", "#c6f2e1", "#06412d"), p("#e0a31a", "#fff0c4", "#5a4207")], deco: e("🧭 🗺️ 🧸 🌳 🦊"), heroes: e("🦊 🐥 🐰 🐑"), props: e("🧭 🧸 ⭐ 🍎") },
    G1: { palettes: [p("#2f86c9", "#d8ecfb", "#143e61"), p("#0f9e6e", "#c6f2e1", "#06412d")], deco: e("👈 👉 🗺️ 🌲 🦊"), heroes: e("🦊 🐿️ 🦉 🐻"), props: e("👈 👉 ⭐ 🧭") },
    G2: { palettes: [p("#8a5ad1", "#e8dcfa", "#33195e"), p("#0f9e6e", "#c6f2e1", "#06412d")], deco: e("🤖 🗺️ ⬆️ 🌿 🦊"), heroes: e("🦊 🤖 🦉 🐇"), props: e("🤖 🗺️ ⭐ 🧭") },
    G3: { palettes: [p("#c9692a", "#fbe0cc", "#552611"), p("#0f9e6e", "#c6f2e1", "#06412d")], deco: e("🧭 ⛰️ 🗺️ 🦅 🦊"), heroes: e("🦊 🦅 🐐 🦌"), props: e("🧭 ⛰️ ⭐ 🗺️") },
    G4: { palettes: [p("#d6558f", "#fadcea", "#5a1b38"), p("#2f9aa8", "#d6f3f6", "#0e414a")], deco: e("🪞 📍 🗺️ ⛰️ 🦊"), heroes: e("🦊 🦉 🐧 🦋"), props: e("🪞 📍 ⭐ 🧭") },
    G5: { palettes: [p("#5d62d1", "#e0e1fa", "#23265e"), p("#0f9e6e", "#c6f2e1", "#06412d")], deco: e("➕ 📍 🗺️ 🌊 🦊"), heroes: e("🦊 🐙 🐋 🦦"), props: e("📍 🗺️ ⭐ 🧭") },
    G6: { palettes: [p("#7a4fd1", "#e6dcfa", "#2b1659"), p("#d1553a", "#fadcd5", "#5a1d10")], deco: e("🔭 📐 🗺️ ✨ 🦊"), heroes: e("🦊 🦉 🦄 🐉"), props: e("🔭 📐 ✨ 🧭") },
  },
};

/** Chartlands: survey towns that collect, chart and compare. */
const CHARTLANDS: WorldLook = {
  styles: ["bubble","sign","balloon"],
  vehicles: ["📊","🚂","🛶"],
  lands: {
    K: { palettes: [p("#3b7be0", "#d3e3fb", "#0f2f66"), p("#e0a31a", "#fff0c4", "#5a4207")], deco: e("📊 🔍 🧺 🍎 🦫"), heroes: e("🦫 🐥 🐰 🐑"), props: e("📊 🍎 ⭐ 🧺") },
    G1: { palettes: [p("#2f9a6a", "#d6f3e5", "#124a32"), p("#3b7be0", "#d3e3fb", "#0f2f66")], deco: e("📊 🔴 🔵 🟢 🦫"), heroes: e("🦫 🐿️ 🦉 🐻"), props: e("📊 🔴 ⭐ 🧺") },
    G2: { palettes: [p("#e0702a", "#fde3cf", "#5a2a0e"), p("#3b7be0", "#d3e3fb", "#0f2f66")], deco: e("卌 📊 📋 🔍 🦫"), heroes: e("🦫 🦊 🐻 🦌"), props: e("卌 📋 ⭐ 📊") },
    G3: { palettes: [p("#8a5ad1", "#e8dcfa", "#33195e"), p("#3b7be0", "#d3e3fb", "#0f2f66")], deco: e("📊 📏 📋 🔍 🦫"), heroes: e("🦫 🦦 🐧 🦭"), props: e("📊 📋 ⭐ 📏") },
    G4: { palettes: [p("#d6558f", "#fadcea", "#5a1b38"), p("#2f9aa8", "#d6f3f6", "#0e414a")], deco: e("📈 🌡️ 📊 🔍 🦫"), heroes: e("🦫 🦉 🦊 🦅"), props: e("📈 🌡️ ⭐ 📊") },
    G5: { palettes: [p("#5d62d1", "#e0e1fa", "#23265e"), p("#0f9d8a", "#c7f3ea", "#06433a")], deco: e("🥧 📊 📈 🔍 🦫"), heroes: e("🦫 🐙 🦋 🦦"), props: e("🥧 📈 ⭐ 📊") },
    G6: { palettes: [p("#7a4fd1", "#e6dcfa", "#2b1659"), p("#d1553a", "#fadcd5", "#5a1d10")], deco: e("📈 🔭 ✨ 🔍 🦫"), heroes: e("🦫 🦉 🦄 🐉"), props: e("📈 🔭 ✨ 📊") },
  },
};

/** Puzzleton: a detective city of stories, clues and slips. */
const PUZZLETON: WorldLook = {
  styles: ["sign","bubble","crystal"],
  vehicles: ["🔎","🚂","🕵️"],
  lands: {
    K: { palettes: [p("#5d6b82", "#d9dee8", "#222a38"), p("#e0a31a", "#fff0c4", "#5a4207")], deco: e("🔎 🧩 🗝️ 🌃 🦝"), heroes: e("🦝 🐥 🐰 🐑"), props: e("🔎 🧩 ⭐ 🍎") },
    G1: { palettes: [p("#2f86c9", "#d8ecfb", "#143e61"), p("#5d6b82", "#d9dee8", "#222a38")], deco: e("📖 🔎 🧩 🌃 🦝"), heroes: e("🦝 🐿️ 🦉 🐻"), props: e("📖 🧩 ⭐ 🔎") },
    G2: { palettes: [p("#8a5ad1", "#e8dcfa", "#33195e"), p("#5d6b82", "#d9dee8", "#222a38")], deco: e("🧱 🔎 📊 🌃 🦝"), heroes: e("🦝 🦊 🦉 🐇"), props: e("🧱 📊 ⭐ 🔎") },
    G3: { palettes: [p("#c9692a", "#fbe0cc", "#552611"), p("#5d6b82", "#d9dee8", "#222a38")], deco: e("🧾 🔎 🗝️ 🌃 🦝"), heroes: e("🦝 🦅 🐐 🦌"), props: e("🧾 🗝️ ⭐ 🔎") },
    G4: { palettes: [p("#d6558f", "#fadcea", "#5a1b38"), p("#2f9aa8", "#d6f3f6", "#0e414a")], deco: e("⚖️ 🔎 🧩 🌃 🦝"), heroes: e("🦝 🦉 🦊 🦅"), props: e("⚖️ 🧩 ⭐ 🔎") },
    G5: { palettes: [p("#0f9d8a", "#c7f3ea", "#06433a"), p("#5d62d1", "#e0e1fa", "#23265e")], deco: e("🧮 🔎 🧩 🌃 🦝"), heroes: e("🦝 🐙 🦋 🦦"), props: e("🧮 🧩 ⭐ 🔎") },
    G6: { palettes: [p("#7a4fd1", "#e6dcfa", "#2b1659"), p("#d1553a", "#fadcd5", "#5a1d10")], deco: e("🏛️ 🔎 ✨ 🌃 🦝"), heroes: e("🦝 🦉 🦄 🐉"), props: e("🏛️ ✨ 🔎 🧩") },
  },
};

const LOOKS: Record<WorldId, WorldLook> = { ns: NUMERIA, tim: CHRONIA, mon: MINTOPIA, pv: BLOCKOPOLIS, nt: PRIMORIA, op: OPERON, rp: PROPORTIA, prb: CHANCERY, fl: ZOOMIA, alg: PATTERNIA, mea: METROVIA, geo: GEOMERIA, pos: WAYFINDER, dat: CHARTLANDS, psr: PUZZLETON };

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

/**
 * Every country (activity) of a world wears its continent's colours and scenery, with its own palette, mascot,
 * prop, answer style and scenery order picked from its id, so neighbours look different.
 */
export function skinFor(world: WorldId, land: Land, activityId: string, place: string): WorldSkin {
  const wl = LOOKS[world];
  const look = wl.lands[land];
  const h = hash(`${world}:${activityId}`);
  const [c1, c2, ink] = look.palettes[h % look.palettes.length]!;
  const start = (h >>> 3) % look.deco.length;
  return {
    world,
    land,
    hero: look.heroes[(h >>> 5) % look.heroes.length]!,
    c1,
    c2,
    ink,
    deco: look.deco.map((_, i) => look.deco[(start + i) % look.deco.length]!),
    treat: look.props[(h >>> 7) % look.props.length]!,
    place,
    style: wl.styles[(h >>> 9) % wl.styles.length]!,
    vehicle: wl.vehicles[(h >>> 11) % wl.vehicles.length]!,
  };
}
