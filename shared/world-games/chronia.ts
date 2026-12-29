import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { caravan } from "./caravan.js";
import { mixup } from "./mixup.js";
import { skyDial } from "./skydial.js";
import { spotlight } from "./spotlight.js";
import { sunMoon } from "./sunmoon.js";
import { calCorner } from "./calcorner.js";
import { dayDoors } from "./daydoors.js";
import { dayStones } from "./daystones.js";
import { tornPage } from "./tornpage.js";
import { howLong } from "./howlong.js";
import { weekSong } from "./weeksong.js";
import { duneRace } from "./dunerace.js";
import { timeWords } from "./timewords.js";
import { YEAR_MARK } from "./text.js";
import { byTier, keypadAsk, opts, pick, pickAsk, ri, wrongNumbers, type Ask, type Level } from "./common.js";
import { worldGameDefiner } from "./defineGame.js";

// Chronia (time): clock towers, calendars and sundials. One generator per family.

export type TimSpec =
  | { world: "tim"; family: "clockRead"; grain: 60 | 30 | 15 | 5 | 1 }
  | { world: "tim"; family: "clockSet"; grain: 60 | 30 | 15 | 5 | 1 }
  | { world: "tim"; family: "routine" }
  | { world: "tim"; family: "mixup" }
  | { world: "tim"; family: "caravan" }
  | { world: "tim"; family: "spotlight" }
  | { world: "tim"; family: "timewords" }
  | { world: "tim"; family: "skydial" }
  | { world: "tim"; family: "sunmoon" }
  | { world: "tim"; family: "calcorner" }
  | { world: "tim"; family: "daydoors" }
  | { world: "tim"; family: "daystones" }
  | { world: "tim"; family: "tornpage" }
  | { world: "tim"; family: "weeksong" }
  | { world: "tim"; family: "howlong" }
  | { world: "tim"; family: "dunerace" }
  | { world: "tim"; family: "partOfDay"; mode: "daynight" | "three" | "ampm" }
  | { world: "tim"; family: "weekday"; kind: "yesterday" | "tomorrow" | "missing" | "order" | "any" }
  | { world: "tim"; family: "month"; kind: "next" | "order" | "days" | "daysSort" | "season" }
  | { world: "tim"; family: "longer"; kind: "duel" | "sort" }
  | { world: "tim"; family: "duration"; grain: "hour" | "half" | "min" | "cross" | "midnight"; ui?: "pick" | "keypad" }
  | { world: "tim"; family: "endTime"; ui: "clock" | "pick"; cross?: boolean }
  | { world: "tim"; family: "convert"; kind: "basic" | "decimal" | "mixed" | "big" }
  | { world: "tim"; family: "calendar"; kind: "weekdayOf" | "weeksAhead" | "jump" | "daysYear" }
  | { world: "tim"; family: "leap" }
  | { world: "tim"; family: "twelve24"; dir?: "to24" | "to12" }
  | { world: "tim"; family: "timetable"; kind: "gap" | "trip" | "connect" | "plan" | "lookup" }
  | { world: "tim"; family: "zone" }
  | { world: "tim"; family: "romanClock" }
  | { world: "tim"; family: "say" }
  | { world: "tim"; family: "unitOrder" };

const pad = (n: number): string => String(n).padStart(2, "0");
const t12 = (h: number, m: number): string => `${h}:${pad(m)}`;
const t24 = (h: number, m: number): string => `${pad(h)}:${pad(m)}`;
const wrapH = (h: number): number => ((((h - 1) % 12) + 12) % 12) + 1;

function dur(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 && m > 0 ? `${h} h ${m} min` : h > 0 ? `${h} h` : `${m} min`;
}

const grainTo = (g: number, tier: number): number => (tier === 1 && g < 60 ? Math.min(60, g * 3 > 60 ? 60 : g * 3) : g);

function minutesFor(rng: Rng, grain: number): number {
  const choices = Array.from({ length: 60 / grain }, (_, i) => i * grain);
  return pick(rng, choices);
}

function clockRead(rng: Rng, l: Level, grainIn: number): Ask {
  const grain = grainTo(grainIn, l.tier);
  const h = ri(rng, 1, 12);
  const m = minutesFor(rng, grain);
  const right = t12(h, m);
  const cand = [t12(wrapH(h + 1), m), t12(wrapH(h - 1), m), t12(h, (m + (grain === 60 ? 30 : grain) + 60) % 60), t12(h, (m - (grain === 60 ? 30 : grain) + 60) % 60), t12(wrapH(m === 0 ? 12 : m / 5), ((h * 5) % 60))].filter((x) => x !== right);
  const wrong = [...new Set(shuffle(rng, cand))].slice(0, 3);
  return pickAsk(rng, right, wrong, "readClock", {}, { kind: "clock", h, m });
}

function clockSet(rng: Rng, l: Level, grainIn: number): Ask {
  const grain = grainTo(grainIn, l.tier);
  const h = ri(rng, 1, 12);
  const m = minutesFor(rng, grain);
  const startM = grain >= 5 ? 0 : (m + ri(rng, 3, 10)) % 60;
  const startH = wrapH(h + ri(rng, 1, 4));
  const right = t12(h, m);
  return {
    game: "clock",
    payload: { ask: right, step: grain >= 5 ? (grain % 15 === 0 ? 15 : 5) : 1, startH, startM: grain >= 5 ? 0 : startM },
    correctId: right,
    options: opts([right, t12(wrapH(h + 1), m), t12(h, (m + 30) % 60)]),
    prompt: "setClock",
    vars: { time: right },
  };
}

const ROUTINES = 4;
function routine(rng: Rng, l: Level): Ask {
  const r = ri(rng, 0, ROUTINES - 1);
  const steps = byTier(l.tier, 3, 3, 4);
  const ids = Array.from({ length: steps }, (_, i) => String(i));
  const answer = ids.join(",");
  return {
    game: "order",
    payload: { items: shuffle(rng, ids).map((id) => ({ id, label: `§rt.${r}.${id}` })), dir: "asc" },
    correctId: answer,
    options: opts([answer, [...ids].reverse().join(","), shuffle(rng, ids).join(",")]),
    prompt: "routine",
    vars: {},
  };
}

interface Event {
  k: string;
  part: 0 | 1 | 2 | 3;
}
// Parts: 0 morning, 1 afternoon, 2 evening, 3 night.
const EVENTS: Event[] = [
  { k: "wake", part: 0 }, { k: "breakfast", part: 0 }, { k: "sunrise", part: 0 }, { k: "assembly", part: 0 },
  { k: "lunch", part: 1 }, { k: "recess", part: 1 }, { k: "playground", part: 1 }, { k: "snack", part: 1 },
  { k: "dinner", part: 2 }, { k: "bath", part: 2 }, { k: "sunset", part: 2 }, { k: "story", part: 2 },
  { k: "sleep", part: 3 }, { k: "stars", part: 3 }, { k: "moon", part: 3 }, { k: "dream", part: 3 },
];

function partOfDay(rng: Rng, l: Level, mode: "daynight" | "three" | "ampm"): Ask {
  const k = byTier(l.tier, 4, 5, 6);
  const binsDef =
    mode === "daynight"
      ? [{ id: "day", label: "§o.day", icon: "☀️" }, { id: "night", label: "§o.night", icon: "🌙" }]
      : mode === "ampm"
        ? [{ id: "am", label: "a.m.", icon: "🌅" }, { id: "pm", label: "p.m.", icon: "🌇" }]
        : [{ id: "morning", label: "§o.morning", icon: "🌅" }, { id: "afternoon", label: "§o.afternoon", icon: "☀️" }, { id: "evening", label: "§o.evening", icon: "🌙" }];
  const binOf = (e: Event): string =>
    mode === "daynight" ? (e.part <= 1 ? "day" : "night") : mode === "ampm" ? (e.part === 0 ? "am" : "pm") : ["morning", "afternoon", "evening", "evening"][e.part]!;
  let items: Event[] = [];
  for (let tries = 0; tries < 50; tries++) {
    items = shuffle(rng, EVENTS).slice(0, k);
    if (new Set(items.map(binOf)).size === binsDef.length) break;
  }
  const answer = items.map((e) => `${e.k}=${binOf(e)}`).join(",");
  return {
    game: "sort",
    payload: { items: items.map((e) => ({ id: e.k, label: `§ev.${e.k}` })), bins: binsDef },
    correctId: answer,
    options: opts([answer, items.map((e) => `${e.k}=${binsDef[0]!.id}`).join(","), items.map((e) => `${e.k}=${binsDef[1]!.id}`).join(",")]),
    prompt: mode === "ampm" ? "sortAmPm" : mode === "three" ? "sortThree" : "sortDayNight",
    vars: {},
  };
}

const day = (i: number): string => `§day.${((i % 7) + 7) % 7}`;

function weekday(rng: Rng, l: Level, kind: "yesterday" | "tomorrow" | "missing" | "order" | "any"): Ask {
  const d = ri(rng, 0, 6);
  const k = kind === "any" ? pick(rng, ["yesterday", "tomorrow", "missing"] as const) : kind;
  if (k === "order") {
    const n = byTier(l.tier, 4, 5, 7);
    const start = ri(rng, 0, 6);
    const ids = Array.from({ length: n }, (_, i) => String((start + i) % 7));
    return {
      game: "order",
      payload: { items: shuffle(rng, ids).map((id) => ({ id, label: day(Number(id)) })), dir: "asc" },
      correctId: ids.join(","),
      options: opts([ids.join(","), [...ids].reverse().join(","), shuffle(rng, ids).join(",")]),
      prompt: "orderDays",
      vars: {},
    };
  }
  if (k === "missing") {
    const seq = [0, 1, 2, 3].map((i) => d + i);
    const hole = ri(rng, 1, 2);
    const shown = seq.map((v, i) => (i === hole ? "…" : `§day.${v % 7}`));
    const others = [0, 1, 2, 3, 4, 5, 6].filter((x) => x !== seq[hole]! % 7);
    return pickAsk(rng, day(seq[hole]!), shuffle(rng, others).slice(0, 3).map(day), "missingDay", { seq: shown.join(" · ") });
  }
  const answer = k === "yesterday" ? d - 1 : d + 1;
  const others = [0, 1, 2, 3, 4, 5, 6].filter((x) => x !== ((answer % 7) + 7) % 7);
  return pickAsk(rng, day(answer), shuffle(rng, others).slice(0, 3).map(day), k === "yesterday" ? "dayBefore" : "dayAfter", { $today: `day.${d}` });
}

const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const mon = (i: number): string => `§mon.${((i % 12) + 12) % 12}`;

function month(rng: Rng, l: Level, kind: "next" | "order" | "days" | "daysSort" | "season"): Ask {
  const m = ri(rng, 0, 11);
  if (kind === "next") {
    const others = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].filter((x) => x !== (m + 1) % 12);
    return pickAsk(rng, mon(m + 1), shuffle(rng, others).slice(0, 3).map(mon), "monthAfter", { $m: `mon.${m}` });
  }
  if (kind === "order") {
    const n = byTier(l.tier, 4, 5, 6);
    const ids = Array.from({ length: n }, (_, i) => String((m + i) % 12));
    return {
      game: "order",
      payload: { items: shuffle(rng, ids).map((id) => ({ id, label: mon(Number(id)) })), dir: "asc" },
      correctId: ids.join(","),
      options: opts([ids.join(","), [...ids].reverse().join(","), shuffle(rng, ids).join(",")]),
      prompt: "orderMonths",
      vars: {},
    };
  }
  if (kind === "days") return pickAsk(rng, MONTH_DAYS[m]!, [28, 29, 30, 31].filter((d) => d !== MONTH_DAYS[m]), "monthDays", { $m: `mon.${m}` });
  if (kind === "season") {
    const seasons = ["winter", "winter", "spring", "spring", "spring", "summer", "summer", "summer", "autumn", "autumn", "autumn", "winter"];
    const s = seasons[m]!;
    return pickAsk(rng, `§season.${s}`, ["winter", "spring", "summer", "autumn"].filter((x) => x !== s).map((x) => `§season.${x}`), "monthSeason", { $m: `mon.${m}` });
  }
  const k = byTier(l.tier, 4, 5, 6);
  const picked = shuffle(rng, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]).slice(0, k);
  const bin = (i: number): string => (MONTH_DAYS[i] === 31 ? "d31" : MONTH_DAYS[i] === 30 ? "d30" : "d28");
  const answer = picked.map((i) => `${i}=${bin(i)}`).join(",");
  return {
    game: "sort",
    payload: { items: picked.map((i) => ({ id: String(i), label: mon(i) })), bins: [{ id: "d31", label: "31", icon: "🗓️" }, { id: "d30", label: "30", icon: "🗓️" }, { id: "d28", label: "28", icon: "🗓️" }] },
    correctId: answer,
    options: opts([answer, picked.map((i) => `${i}=d31`).join(","), picked.map((i) => `${i}=d30`).join(",")]),
    prompt: "sortMonths",
    vars: {},
  };
}

// How long things take, in seconds. Class: 0 seconds, 1 minutes, 2 hours.
const DURATIONS: { k: string; s: number }[] = [
  { k: "blink", s: 1 }, { k: "clap", s: 2 }, { k: "jump", s: 3 }, { k: "washHands", s: 20 }, { k: "tieShoes", s: 30 },
  { k: "brushTeeth", s: 180 }, { k: "sing", s: 240 }, { k: "walkSchool", s: 600 }, { k: "bakeCookies", s: 900 }, { k: "eatLunch", s: 1200 },
  { k: "movie", s: 7200 }, { k: "schoolDay", s: 21600 }, { k: "sleep", s: 32400 }, { k: "carTrip", s: 10800 },
];
const unitClass = (s: number): number => (s < 60 ? 0 : s < 3600 ? 1 : 2);

function longer(rng: Rng, l: Level, kind: "duel" | "sort"): Ask {
  if (kind === "sort") {
    const k = byTier(l.tier, 3, 4, 5);
    let items = shuffle(rng, DURATIONS).slice(0, k);
    for (let tries = 0; tries < 30 && new Set(items.map((d) => unitClass(d.s))).size < 2; tries++) items = shuffle(rng, DURATIONS).slice(0, k);
    const bins = [{ id: "u0", label: "§u.seconds", icon: "⚡" }, { id: "u1", label: "§u.minutes", icon: "⏱️" }, { id: "u2", label: "§u.hours", icon: "🕰️" }];
    const answer = items.map((d) => `${d.k}=u${unitClass(d.s)}`).join(",");
    return {
      game: "sort",
      payload: { items: items.map((d) => ({ id: d.k, label: `§du.${d.k}` })), bins },
      correctId: answer,
      options: opts([answer, items.map((d) => `${d.k}=u0`).join(","), items.map((d) => `${d.k}=u2`).join(",")]),
      prompt: "sortUnits",
      vars: {},
    };
  }
  let a = pick(rng, DURATIONS);
  let b = pick(rng, DURATIONS);
  while (b.k === a.k || Math.max(a.s, b.s) / Math.min(a.s, b.s) < 3) {
    a = pick(rng, DURATIONS);
    b = pick(rng, DURATIONS);
  }
  const ask = rng() < 0.7 ? "bigger" : "smaller";
  const win = (ask === "bigger" ? a.s > b.s : a.s < b.s) ? "a" : "b";
  return {
    game: "duel",
    payload: { a: { label: `§du.${a.k}` }, b: { label: `§du.${b.k}` }, ask, allowEqual: false },
    correctId: win,
    options: opts(["a", "b"]),
    prompt: ask === "bigger" ? "longer" : "shorter",
    vars: {},
  };
}

function durationAsk(rng: Rng, l: Level, grain: string, ui: "pick" | "keypad"): Ask {
  let from: string;
  let to: string;
  let minutes: number;
  let unit: "min" | "h" = "min";
  if (grain === "hour") {
    const h = ri(rng, 1, 8);
    const k = ri(rng, 1, byTier(l.tier, 3, 4, 5));
    from = t12(h, 0);
    to = t12(wrapH(h + k), 0);
    minutes = k * 60;
    unit = "h";
  } else if (grain === "half") {
    const h = ri(rng, 1, 9);
    const m0 = pick(rng, [0, 30]);
    const k = ri(rng, 1, byTier(l.tier, 4, 5, 6)) * 30;
    const endTotal = h * 60 + m0 + k;
    from = t12(h, m0);
    to = t12(wrapH(Math.floor(endTotal / 60)), endTotal % 60);
    minutes = k;
  } else if (grain === "min") {
    const h = ri(rng, 1, 11);
    const a = ri(rng, 0, 4) * 5 + (l.tier >= 3 ? ri(rng, 0, 4) : 0);
    const b = a + ri(rng, 1, 11) * 5;
    from = t12(h, a);
    to = t12(h, Math.min(59, b));
    minutes = Math.min(59, b) - a;
  } else if (grain === "cross") {
    const h = ri(rng, 1, 11);
    const a = ri(rng, 3, 5) * 10;
    const b = ri(rng, 1, 4) * 10;
    from = t12(h, a);
    to = t12(h + 1, b);
    minutes = 60 - a + b;
  } else {
    const startH = ri(rng, 20, 23);
    const startM = pick(rng, [0, 15, 30, 40, 45]);
    minutes = ri(rng, 2, byTier(l.tier, 5, 8, 10)) * 30 + (rng() < 0.5 ? 0 : 15);
    const endTotal = (startH * 60 + startM + minutes) % 1440;
    from = t24(startH, startM);
    to = t24(Math.floor(endTotal / 60), endTotal % 60);
  }
  const vars = { from, to };
  if (ui === "keypad") {
    const value = unit === "h" ? minutes / 60 : minutes;
    return keypadAsk(rng, value, unit === "h" ? "durHours" : "durMinutes", vars, `${from} → ${to}`, { suffix: unit, spread: unit === "h" ? 1 : 10, maxLen: 4 });
  }
  const wrong = wrongNumbers(rng, minutes, [minutes + 30, minutes - 30, minutes + 10, minutes - 10, minutes + 60, minutes - 15, minutes + 15], 3, 15, (v) => v > 0);
  return pickAsk(rng, minutes, wrong, "durAsk", vars, { kind: "text", text: `${from} → ${to}` }, (v) => dur(Number(v)));
}

function endTime(rng: Rng, l: Level, ui: "clock" | "pick", cross: boolean): Ask {
  const h = ri(rng, 1, 11);
  const m = cross ? ri(rng, 3, 5) * 10 : ri(rng, 0, 5) * 5;
  const add = cross ? ri(rng, 2, 5) * 10 + 10 : ri(rng, 1, byTier(l.tier, 3, 5, 8)) * 5;
  const total = h * 60 + m + add;
  const eh = wrapH(Math.floor(total / 60));
  const em = total % 60;
  const right = t12(eh, em);
  const vars = { start: t12(h, m), add };
  if (ui === "clock") {
    return {
      game: "clock",
      payload: { ask: `${t12(h, m)} + ${add} min`, step: 5, startH: h, startM: m },
      correctId: right,
      options: opts([right, t12(eh, (em + 10) % 60), t12(wrapH(eh + 1), em)]),
      prompt: "endClock",
      vars,
    };
  }
  const wrong = [t12(eh, (em + 10) % 60), t12(eh, (em + 50) % 60), t12(wrapH(eh + 1), em), t12(wrapH(eh - 1), em)].filter((x) => x !== right);
  return pickAsk(rng, right, [...new Set(wrong)].slice(0, 3), "endPick", vars);
}

const UNITS = [
  { s: "seconds", b: "minutes", per: 60, one: "minute" },
  { s: "minutes", b: "hours", per: 60, one: "hour" },
  { s: "hours", b: "days", per: 24, one: "day" },
  { s: "days", b: "weeks", per: 7, one: "week" },
  { s: "months", b: "years", per: 12, one: "year" },
  { s: "days", b: "years", per: 365, one: "year" },
];

function convert(rng: Rng, l: Level, kind: "basic" | "decimal" | "mixed" | "big"): Ask {
  if (kind === "decimal") {
    const halves = ri(rng, 1, byTier(l.tier, 4, 6, 9)) / 2;
    const quarter = rng() < 0.4 && l.tier >= 2;
    const hours = quarter ? ri(rng, 1, 6) / 4 : halves;
    return keypadAsk(rng, hours * 60, "convDecimal", { h: hours }, `${hours} h = ? min`, { suffix: "min", spread: 15, maxLen: 4 });
  }
  if (kind === "mixed") {
    const minutes = ri(rng, 62, byTier(l.tier, 110, 180, 300));
    const fixed = minutes % 10 === 0 ? minutes : Math.round(minutes / 5) * 5;
    const wrong = [dur(fixed + 10), dur(fixed - 10), dur(fixed + 40), `${Math.floor(fixed / 60)} h ${(fixed % 60) + 40} min`].filter((x) => x !== dur(fixed));
    return pickAsk(rng, dur(fixed), [...new Set(wrong)].slice(0, 3), "convMixed", { n: fixed });
  }
  const u = kind === "big" ? pick(rng, UNITS.slice(0, 3)) : pick(rng, UNITS.slice(0, l.tier >= 3 ? 6 : 4));
  const n = rng() < 0.3 && kind === "basic" ? 1 : ri(rng, 2, byTier(l.tier, 4, 6, 9));
  const answer = n * u.per;
  if (n === 1) {
    return pickAsk(rng, answer, wrongNumbers(rng, answer, [answer * 10, answer / 10, answer + 10, answer - 10, 100, 12], 3, 10, (v) => v > 0 && Number.isInteger(v)), "convOne", { $small: `u.${u.s}`, $bigOne: `u1.${u.one}` });
  }
  if (kind === "big" || l.tier >= 3) return keypadAsk(rng, answer, "convBig", { n, $small: `u.${u.s}`, $big: `u.${u.b}` }, `${n} ${u.b} = ?`, { spread: u.per, maxLen: 6 });
  return pickAsk(rng, answer, wrongNumbers(rng, answer, [answer * 10, answer / 10, answer + 10, answer - 10, n + u.per, u.per], 3, 10, (v) => v > 0 && Number.isInteger(v)), "convBig", { n, $small: `u.${u.s}`, $big: `u.${u.b}` });
}

function calendar(rng: Rng, l: Level, kind: "weekdayOf" | "weeksAhead" | "jump" | "daysYear"): Ask {
  if (kind === "weekdayOf") {
    const first = ri(rng, 0, 6);
    const d = ri(rng, 2, byTier(l.tier, 8, 15, 28));
    const answer = (first + d - 1) % 7;
    const others = [0, 1, 2, 3, 4, 5, 6].filter((x) => x !== answer);
    return pickAsk(rng, day(answer), shuffle(rng, others).slice(0, 3).map(day), "calWeekday", { $first: `day.${first}`, d });
  }
  if (kind === "daysYear") {
    const leap = rng() < 0.5;
    const y = leap ? pick(rng, [2020, 2024, 2028, 2032]) : pick(rng, [2021, 2022, 2023, 2025]);
    return pickAsk(rng, leap ? 366 : 365, [leap ? 365 : 366, 364, 360], "daysYear", { y: `${y}${YEAR_MARK}`, $leap: leap ? "o.isLeap" : "o.notLeap" });
  }
  const m = pick(rng, [0, 2, 4, 6, 7, 9, 11, 3, 5, 8, 10]);
  const len = MONTH_DAYS[m]!;
  const w = ri(rng, 1, 3);
  if (kind === "weeksAhead") {
    const d = ri(rng, 1, Math.max(1, len - 7 * w));
    const answer = d + 7 * w;
    return pickAsk(rng, answer, wrongNumbers(rng, answer, [answer + 7, answer - 7, answer + 1, answer - 1], 3, 3, (v) => v >= 1 && v <= len), "weeksAhead", { $m: `mon.${m}`, d, w });
  }
  const d = ri(rng, Math.max(1, len - 14), len);
  const raw = d + 7 * w;
  const answer = raw > len ? raw - len : raw;
  return keypadAsk(rng, answer, "calJump", { d, len, w }, `${d} + ${w} × 7`, { spread: 7, maxLen: 2 });
}

const isLeap = (y: number): boolean => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

function leap(rng: Rng, l: Level): Ask {
  const years = new Set<number>();
  const pool = l.tier >= 3 ? [1900, 2000, 2100, 1800, 1996, 2023, 2024, 2025, 2026, 2028, 2032, 2036, 1988] : [2020, 2021, 2022, 2023, 2024, 2025, 2026, 2027, 2028, 2029, 2030, 2031, 2032];
  while (years.size < 6) years.add(pick(rng, pool));
  const list = [...years];
  if (!list.some(isLeap)) list[0] = 2024;
  const caught = list.filter(isLeap).map(String).sort();
  return {
    game: "catch",
    payload: { target: "§o.leapYears", items: list.map((y) => ({ id: String(y), label: `${y}${YEAR_MARK}` })) },
    correctId: caught.join(","),
    options: opts([caught.join(","), list.map(String).sort().join(","), "2024"]),
    prompt: "leap",
    vars: {},
  };
}

const pm = (h: number, m: number): string => `${wrapH(h)}:${pad(m)} ${h >= 12 ? "p.m." : "a.m."}`;

function twelve24(rng: Rng, l: Level, dir: "to24" | "to12" | undefined): Ask {
  const h = ri(rng, 0, 23);
  const m = byTier(l.tier, pick(rng, [0, 30]), pick(rng, [0, 15, 30, 45]), ri(rng, 0, 11) * 5);
  const toTwentyFour = dir === "to24" || (dir === undefined && rng() < 0.5);
  if (toTwentyFour) {
    const right = t24(h, m);
    const wrong = [t24((h + 12) % 24, m), t24(h, (m + 30) % 60), t24((h + 1) % 24, m), t24((h + 11) % 24, m)].filter((x) => x !== right);
    return pickAsk(rng, right, [...new Set(wrong)].slice(0, 3), "to24", { t: pm(h, m) });
  }
  const right = pm(h, m);
  const wrong = [pm((h + 12) % 24, m), pm((h + 1) % 24, m), pm((h + 11) % 24, m), pm(h, (m + 30) % 60)].filter((x) => x !== right);
  return pickAsk(rng, right, [...new Set(wrong)].slice(0, 3), "to12", { t: t24(h, m) });
}

const STOPS = ["🏫", "🏛️", "🌳", "🏰", "🛒", "⚓", "🎡"];
const RIDES = ["🚌", "🚆", "🚢"];

function timetable(rng: Rng, l: Level, kind: "gap" | "trip" | "connect" | "plan" | "lookup"): Ask {
  const sh = ri(rng, 7, 15);
  const sm = ri(rng, 0, 11) * 5;
  const start = sh * 60 + sm;
  const hm = (total: number): string => t24(Math.floor(total / 60) % 24, total % 60);
  if (kind === "plan") {
    const times = [start, start + ri(rng, 3, 9) * 5, start + ri(rng, 12, 20) * 5].map((v) => v);
    const rides = shuffle(rng, RIDES);
    const ids = ["0", "1", "2"];
    return {
      game: "order",
      payload: { items: shuffle(rng, ids).map((id) => ({ id, label: `${rides[Number(id)]} ${hm(times[Number(id)]!)}` })), dir: "asc" },
      correctId: ids.join(","),
      options: opts([ids.join(","), [...ids].reverse().join(","), "1,0,2"]),
      prompt: "plan",
      vars: {},
    };
  }
  if (kind === "connect") {
    const arrive = start;
    const gap = ri(rng, 1, 9) * 5;
    const need = pick(rng, [10, 15]);
    const ok = gap >= need;
    return pickAsk(rng, ok ? "yes" : "no", [ok ? "no" : "yes"], "connect", { arrive: hm(arrive), leave: hm(arrive + gap), need }, undefined, (v) => `§o.${String(v)}`);
  }
  const span = ri(rng, 2, byTier(l.tier, 6, 12, 20)) * 5;
  const a = STOPS[ri(rng, 0, 2)]!;
  const b = STOPS[ri(rng, 3, 6)]!;
  if (kind === "lookup") {
    const answer = hm(start + span);
    const wrong = [hm(start + span + 10), hm(start + span - 10), hm(start + span + 5), hm(start + 2 * span)].filter((x) => x !== answer);
    return pickAsk(rng, answer, [...new Set(wrong)].slice(0, 3), "lookup", { a, b, at: hm(start) }, { kind: "text", text: `${a} ${hm(start)}   ·   ${b} ?` });
  }
  const text = kind === "trip" ? `${RIDES[ri(rng, 0, 2)]} ${hm(start)} → ${hm(start + span)}` : `${a} ${hm(start)}   ·   ${b} ${hm(start + span)}`;
  const wrong = wrongNumbers(rng, span, [span + 10, span - 10, span + 5, span - 5, span + 60], 3, 10, (v) => v > 0);
  return pickAsk(rng, span, wrong, kind === "trip" ? "tripMinutes" : "gapMinutes", { a, b }, { kind: "text", text }, (v) => dur(Number(v)));
}

function zone(rng: Rng, l: Level): Ask {
  const h = ri(rng, 0, 23);
  const m = pick(rng, [0, 0, 30]);
  const diff = ri(rng, 1, byTier(l.tier, 3, 6, 9));
  const behind = rng() < 0.5;
  const right = t24((((h + (behind ? -diff : diff)) % 24) + 24) % 24, m);
  const wrong = [t24((((h + (behind ? diff : -diff)) % 24) + 24) % 24, m), t24((h + 1) % 24, m), t24((h + 23) % 24, m), t24((h + 12) % 24, m)].filter((x) => x !== right);
  return pickAsk(rng, right, [...new Set(wrong)].slice(0, 3), behind ? "zoneBehind" : "zoneAhead", { t: t24(h, m), diff });
}

const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

function romanClock(rng: Rng): Ask {
  const n = ri(rng, 1, 12);
  const toRoman = rng() < 0.5;
  const others = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].filter((x) => x !== n);
  const wrong = shuffle(rng, others).slice(0, 3);
  if (toRoman) return pickAsk(rng, ROMAN[n]!, wrong.map((x) => ROMAN[x]!), "romanFace", { n });
  return pickAsk(rng, n, wrong, "romanHour", { r: ROMAN[n]! });
}

function say(rng: Rng, l: Level): Ask {
  const h = ri(rng, 1, 12);
  const m = byTier(l.tier, pick(rng, [0, 15, 30, 45]), ri(rng, 1, 11) * 5, ri(rng, 1, 59));
  const right = `⟦say:${h}:${m}⟧`;
  const wrong = [`⟦say:${h}:${(m + 15) % 60}⟧`, `⟦say:${wrapH(h + 1)}:${m}⟧`, `⟦say:${h}:${(60 - m) % 60}⟧`, `⟦say:${wrapH(h - 1)}:${m}⟧`].filter((x) => x !== right);
  return pickAsk(rng, right, [...new Set(wrong)].slice(0, 3), "sayTime", {}, { kind: "clock", h, m });
}

function unitOrder(rng: Rng): Ask {
  const all = ["seconds", "minutes", "hours", "days", "weeks", "months", "years"];
  const start = ri(rng, 0, 3);
  const ids = all.slice(start, start + 4);
  return {
    game: "order",
    payload: { items: shuffle(rng, ids).map((id) => ({ id, label: `§u.${id}` })), dir: "asc" },
    correctId: ids.join(","),
    options: opts([ids.join(","), [...ids].reverse().join(","), shuffle(rng, ids).join(",")]),
    prompt: "unitOrder",
    vars: {},
  };
}

/** Rolls one fresh Chronia question. */
export function rollChronia(spec: TimSpec, rng: Rng, l: Level): Ask {
  switch (spec.family) {
    case "clockRead": return clockRead(rng, l, spec.grain);
    case "clockSet": return clockSet(rng, l, spec.grain);
    case "routine": return routine(rng, l);
    case "mixup": return mixup(rng, l);
    case "caravan": return caravan(rng, l);
    case "spotlight": return spotlight(rng, l);
    case "timewords": return timeWords(rng, l);
    case "partOfDay": return partOfDay(rng, l, spec.mode);
    case "skydial": return skyDial(rng, l);
    case "sunmoon": return sunMoon(rng, l);
    case "calcorner": return calCorner(rng, l);
    case "daydoors": return dayDoors(rng, l);
    case "daystones": return dayStones(rng, l);
    case "tornpage": return tornPage(rng, l);
    case "weeksong": return weekSong(rng, l);
    case "howlong": return howLong(rng, l);
    case "dunerace": return duneRace(rng, l);
    case "weekday": return weekday(rng, l, spec.kind);
    case "month": return month(rng, l, spec.kind);
    case "longer": return longer(rng, l, spec.kind);
    case "duration": return durationAsk(rng, l, spec.grain, spec.ui ?? "pick");
    case "endTime": return endTime(rng, l, spec.ui, spec.cross === true);
    case "convert": return convert(rng, l, spec.kind);
    case "calendar": return calendar(rng, l, spec.kind);
    case "leap": return leap(rng, l);
    case "twelve24": return twelve24(rng, l, spec.dir);
    case "timetable": return timetable(rng, l, spec.kind);
    case "zone": return zone(rng, l);
    case "romanClock": return romanClock(rng);
    case "say": return say(rng, l);
    case "unitOrder": return unitOrder(rng);
  }
}

/** One game of this world. An activity imports it from here, so it only brings this world's rules with it. */
export const defineWorldGame = worldGameDefiner(rollChronia);
