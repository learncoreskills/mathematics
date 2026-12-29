import { shuffle, type Rng } from "@learncoreskills/activity-kit";

import { byTier, keypadAsk, opts, pick, pickAsk, ri, wrongNumbers, type Ask, type Level } from "./common.js";
import { shopkeeper } from "./shopkeeper.js";
import { coinFree } from "./coinFree.js";
import { coinShop } from "./coinShop.js";
import { coinPairs } from "./coinPairs.js";
import { coinBelt } from "./coinBelt.js";
import { nameMoney } from "./nameMoney.js";
import { coinSwap } from "./coinSwap.js";
import { coinShelf } from "./coinShelf.js";
import { coinRace } from "./coinRace.js";
import { worldGameDefiner } from "./defineGame.js";

// Mintopia (money): markets, tills and treasure coins. Amounts are whole cents inside, written as $ or ¢ for the child.

export type MonSpec =
  | { world: "mon"; family: "coinMatch" }
  | { world: "mon"; family: "coinShop" }
  | { world: "mon"; family: "coinPairs" }
  | { world: "mon"; family: "pay"; coins?: number[]; fewest?: boolean; one?: boolean }
  | { world: "mon"; family: "purse"; same?: boolean; typed?: boolean }
  | { world: "mon"; family: "enough" }
  | { world: "mon"; family: "basket"; items?: 2 | 3; dollars?: boolean }
  | { world: "mon"; family: "change"; dollars?: boolean }
  | { world: "mon"; family: "compare" }
  | { world: "mon"; family: "format"; kind: "write" | "toCents" | "toDollars" }
  | { world: "mon"; family: "coinSet" }
  | { world: "mon"; family: "greedy" }
  | { world: "mon"; family: "times" }
  | { world: "mon"; family: "split" }
  | { world: "mon"; family: "bestBuy" }
  | { world: "mon"; family: "perUnit" }
  | { world: "mon"; family: "sale"; ask?: "sale" | "off" }
  | { world: "mon"; family: "budget" }
  | { world: "mon"; family: "receipt" }
  | { world: "mon"; family: "estimate"; kind: "total" | "enough" }
  | { world: "mon"; family: "shopSort" }
  | { world: "mon"; family: "coinFree" }
  | { world: "mon"; family: "coinShelf" }
  | { world: "mon"; family: "snap" }
  | { world: "mon"; family: "coinBelt" }
  | { world: "mon"; family: "nameMoney" }
  | { world: "mon"; family: "coinSwap" }
  | { world: "mon"; family: "coinRace" }
  | { world: "mon"; family: "symbol" }
  | { world: "mon"; family: "shopkeeper" };

const $ = (cents: number): string => `$${(cents / 100).toFixed(2)}`;
const money = (cents: number): string => $(cents);
const ITEMS = ["🍎", "🥖", "🥛", "🧸", "⚽", "🍪", "🚗", "📒", "🖍️", "🍌"];
const UNITS = [1, 2, 5, 10];
const CENT_COINS = [1, 5, 10, 25, 50];

/** Fewest coins to make `target` (every coin value given). */
function fewestCoins(target: number, coins: number[]): number {
  const best = Array<number>(target + 1).fill(Infinity);
  best[0] = 0;
  for (let t = 1; t <= target; t++) for (const c of coins) if (c <= t && best[t - c]! + 1 < best[t]!) best[t] = best[t - c]! + 1;
  return best[target]!;
}

/** A canonical fewest-coins answer, biggest first. */
function greedyList(target: number, coins: number[]): number[] {
  const sorted = [...coins].sort((a, b) => b - a);
  const out: number[] = [];
  let rest = target;
  // The coin sets used here are canonical (greedy is optimal), so this equals the fewest.
  for (const c of sorted) while (rest >= c) {
    out.push(c);
    rest -= c;
  }
  return out;
}

const unitOf = (l: Level): string | undefined => (l.lv >= 2 ? "¢" : undefined);

function coinMatch(rng: Rng, l: Level): Ask {
  const values = l.lv === 0 ? UNITS : [1, 2, 5, 10, 20];
  const n = pick(rng, values);
  const toy = pick(rng, ITEMS);
  const wrong = values.filter((v) => v !== n);
  return pickAsk(rng, n, shuffle(rng, wrong).slice(0, 3), "coinMatch", { n, toy }, { kind: "text", text: `${toy} = ${n}` }, (v) => `🪙 ${v}`);
}

function pay(rng: Rng, l: Level, coinsIn: number[] | undefined, fewest: boolean, one: boolean): Ask {
  const coins = coinsIn ?? (l.lv >= 2 ? CENT_COINS : UNITS);
  const unit = unitOf(l);
  const max = l.lv === 0 ? 10 : l.lv === 1 ? byTier(l.tier, 10, 15, 20) : byTier(l.tier, 30, 60, 100);
  let target: number;
  if (one) target = pick(rng, coins);
  else {
    do target = ri(rng, 2, max);
    while (fewest && fewestCoins(target, coins) < 2);
  }
  const best = fewestCoins(target, coins);
  const answer = greedyList(target, coins);
  const cap = one ? 1 : fewest ? best : Math.min(10, target + 1);
  return {
    game: "tray",
    payload: { pieces: coins.map((c) => ({ id: String(c), label: String(c), value: c, emoji: "🪙" })), target, showTotal: !fewest && l.tier < 3, cap, ...(unit !== undefined && { unit }) },
    correctId: answer.join(","),
    options: opts([answer.join(","), [...answer, 1].join(","), answer.slice(1).join(",") || "1"]),
    prompt: one ? "payOne" : fewest ? "payFewest" : "pay",
    vars: { n: target, k: best },
    rule: { kind: "tray", target, ...(fewest && { fewest: best }), ...(one && { fewest: 1 }) },
  };
}

function purse(rng: Rng, l: Level, same: boolean, typed: boolean): Ask {
  const coinsAvail = l.lv >= 2 ? CENT_COINS : UNITS;
  let values: number[];
  if (same) {
    const c = pick(rng, [2, 5, 10]);
    values = Array<number>(ri(rng, 2, byTier(l.tier, 4, 5, 7))).fill(c);
  } else {
    const k = ri(rng, 3, byTier(l.tier, 4, 5, 6));
    values = Array.from({ length: k }, () => pick(rng, coinsAvail));
  }
  const total = values.reduce((a, b) => a + b, 0);
  const unit = unitOf(l);
  const picture = { kind: "coins", values: [...values].sort((a, b) => b - a), ...(unit !== undefined && { unit }) };
  if (typed) return keypadAsk(rng, total, "purse", {}, "🪙 + 🪙 + … = ?", { ...(unit !== undefined && { suffix: unit }), maxLen: 4, spread: 5 });
  const wrong = wrongNumbers(rng, total, [total + 1, total - 1, total + 5, total - 5, total + 10], 3, 5, (v) => v > 0);
  return pickAsk(rng, total, wrong, "purse", {}, picture, (v) => `${v}${unit ?? ""}`);
}

function enough(rng: Rng, l: Level): Ask {
  const max = l.lv <= 1 ? byTier(l.tier, 10, 15, 20) : 100;
  const price = ri(rng, 3, max);
  const purseHas = Math.max(1, Math.min(max + 5, price + ri(rng, -4, 4)));
  const ok = purseHas >= price;
  const toy = pick(rng, ITEMS);
  return pickAsk(rng, ok ? "yes" : "no", [ok ? "no" : "yes"], "enough", { price, has: purseHas, toy }, { kind: "text", text: `${toy} ${price}   ·   👛 ${purseHas}` }, (v) => `§o.${String(v)}`);
}

function basket(rng: Rng, l: Level, items: number, dollars: boolean): Ask {
  const k = items;
  const decimals = dollars || l.lv >= 3;
  const chosen = shuffle(rng, ITEMS).slice(0, k);
  const prices = chosen.map(() => (decimals ? ri(rng, 1, byTier(l.tier, 5, 9, 14)) * 25 + (l.lv >= 4 ? ri(rng, 0, 3) * 5 : 0) : ri(rng, 1, byTier(l.tier, 9, 40, 60))));
  const total = prices.reduce((a, b) => a + b, 0);
  const label = (p: number): string => (decimals ? money(p) : `${p}¢`);
  const expr = chosen.map((e, i) => `${e} ${label(prices[i]!)}`).join("  +  ");
  if (decimals) return keypadAsk(rng, total / 100, "basket", {}, expr, { prefix: "$", dot: true, places: 2, maxLen: 6, spread: 5 });
  return keypadAsk(rng, total, "basket", {}, expr, { suffix: "¢", maxLen: 3, spread: 5 });
}

function change(rng: Rng, l: Level, dollars: boolean): Ask {
  const decimals = dollars || l.lv >= 3;
  const paidChoices = decimals ? [500, 1000, 2000] : [20, 50, 100];
  const paid = pick(rng, paidChoices);
  const cost = decimals ? ri(rng, 4, (paid / 5) - 1) * 5 : ri(rng, 3, paid - 3) + 0;
  const left = paid - cost;
  const costShown = decimals ? money(cost) : `${cost}¢`;
  const paidShown = decimals ? money(paid) : `${paid}¢`;
  const vars = { cost: costShown, paid: paidShown };
  if (decimals) return keypadAsk(rng, left / 100, "change", vars, `${paidShown} − ${costShown}`, { prefix: "$", dot: true, places: 2, maxLen: 6, spread: 5 });
  return keypadAsk(rng, left, "change", vars, `${paidShown} − ${costShown}`, { suffix: "¢", maxLen: 3, spread: 5 });
}

function compare(rng: Rng, l: Level): Ask {
  const dollars = l.lv >= 3;
  const a = dollars ? ri(rng, 100, 999) : ri(rng, 3, 99);
  let b = dollars ? ri(rng, 100, 999) : ri(rng, 3, 99);
  if (dollars && l.tier >= 2 && rng() < 0.6) b = a + pick(rng, [-10, 10, -5, 5, -90, 90]);
  if (a === b) b = a + 5;
  const ask = rng() < 0.7 ? "smaller" : "bigger";
  const win = (ask === "smaller" ? a < b : a > b) ? "a" : "b";
  const lab = (v: number): string => (dollars ? money(v) : `${v}¢`);
  return { game: "duel", payload: { a: { label: lab(a) }, b: { label: lab(b) }, ask, allowEqual: false }, correctId: win, options: opts(["a", "b"]), prompt: ask === "smaller" ? "cheaper" : "dearer", vars: {} };
}

function format(rng: Rng, l: Level, kind: "write" | "toCents" | "toDollars"): Ask {
  const d = ri(rng, 1, byTier(l.tier, 9, 20, 99));
  const c = pick(rng, [5, 10, 25, 40, 50, 75, 80, 95, ri(rng, 1, 99)]);
  const cents = d * 100 + c;
  if (kind === "write") {
    const cc = String(c).padStart(2, "0");
    const right = `$${d}.${cc}`;
    const wrong = [`$${d}.${cc.split("").reverse().join("")}`, `$${d}${cc}`, `$0.${cc}`, `$${d * 10}.${cc}`, `$${d + 1}.${cc}`, `$${d + 2}.${cc}`].filter((x) => x !== right);
    return pickAsk(rng, right, [...new Set(wrong)].slice(0, 3), "writePrice", { d, c });
  }
  if (kind === "toCents") return keypadAsk(rng, cents, "toCents", { amount: money(cents) }, `${money(cents)} = ? ¢`, { suffix: "¢", maxLen: 5, spread: 20 });
  const wrong = [$(cents * 10), $(cents / 10), $(cents + 100), $(Math.floor(cents / 100) * 100 + (cents % 10) * 10)].filter((x) => x !== $(cents));
  return pickAsk(rng, $(cents), [...new Set(wrong)].slice(0, 3), "toDollars", { cents });
}

function coinSet(rng: Rng, l: Level): Ask {
  const coins = l.lv >= 2 ? CENT_COINS : UNITS;
  const target = ri(rng, 6, byTier(l.tier, 15, 40, 60));
  const build = (sum: number): string | undefined => {
    const out: number[] = [];
    let rest = sum;
    let guard = 0;
    while (rest > 0 && guard++ < 12) {
      const fit = coins.filter((c) => c <= rest);
      const c = pick(rng, fit);
      out.push(c);
      rest -= c;
    }
    return rest === 0 && out.length >= 2 ? out.sort((a, b) => b - a).join(" + ") : undefined;
  };
  const right = build(target) ?? greedyList(target, coins).join(" + ");
  const wrongs = new Set<string>();
  for (let tries = 0; tries < 60 && wrongs.size < 3; tries++) {
    const w = build(target + pick(rng, [-3, -2, -1, 1, 2, 3, 5, -5]));
    if (w !== undefined && w !== right && !wrongs.has(w)) {
      const sum = w.split(" + ").reduce((a, b) => a + Number(b), 0);
      if (sum !== target) wrongs.add(w);
    }
  }
  for (let k = 1; wrongs.size < 3; k++) wrongs.add(`${target + k}`);
  return pickAsk(rng, right, [...wrongs], "coinSet", { n: target, unit: unitOf(l) ?? "" });
}

function greedy(rng: Rng): Ask {
  const target = ri(rng, 30, 99);
  const best = [...CENT_COINS].sort((a, b) => b - a).find((c) => c <= target)!;
  return pickAsk(rng, best, CENT_COINS.filter((c) => c !== best).slice(0, 3), "greedy", { n: target }, undefined, (v) => `🪙 ${v}¢`);
}

function times(rng: Rng, l: Level): Ask {
  const qty = ri(rng, 2, byTier(l.tier, 4, 6, 9));
  const each = ri(rng, 2, 18) * 10 + (l.tier >= 2 ? pick(rng, [0, 5]) : 0);
  const total = qty * each;
  return keypadAsk(rng, total / 100, "times", { qty, each: money(each) }, `${qty} × ${money(each)}`, { prefix: "$", dot: true, places: 2, maxLen: 6, spread: 5 });
}

function split(rng: Rng, l: Level): Ask {
  const people = ri(rng, 2, byTier(l.tier, 4, 5, 6));
  const share = ri(rng, 3, 25) * 10 + pick(rng, [0, 5]);
  const bill = people * share;
  return keypadAsk(rng, share / 100, "split", { bill: money(bill), people }, `${money(bill)} ÷ ${people}`, { prefix: "$", dot: true, places: 2, maxLen: 6, spread: 5 });
}

function bestBuy(rng: Rng): Ask {
  const n = pick(rng, [2, 3, 4]);
  const packPer = ri(rng, 8, 20) * 10;
  const pack = packPer * n;
  let single = packPer + pick(rng, [-20, -10, 10, 20, 30]);
  if (single === packPer) single += 10;
  const swap = rng() < 0.5;
  const aLabel = `${n} / ${money(pack)}`;
  const bLabel = `${money(single)} ×1`;
  const [a, b] = swap ? [bLabel, aLabel] : [aLabel, bLabel];
  const packCheaper = packPer < single;
  const win = swap ? (packCheaper ? "b" : "a") : packCheaper ? "a" : "b";
  return { game: "duel", payload: { a: { label: a }, b: { label: b }, ask: "smaller", allowEqual: false }, correctId: win, options: opts(["a", "b"]), prompt: "bestBuy", vars: {} };
}

function perUnit(rng: Rng, l: Level): Ask {
  const per100 = ri(rng, 4, 40) * 10;
  const size = pick(rng, l.tier === 1 ? [200, 300, 500] : [200, 250, 400, 500, 750]);
  const price = (per100 * size) / 100;
  return keypadAsk(rng, per100 / 100, "perUnit", { size, price: money(price) }, `${money(price)} / ${size} g`, { prefix: "$", dot: true, places: 2, maxLen: 6, spread: 5 });
}

function sale(rng: Rng, l: Level, ask: "sale" | "off"): Ask {
  const price = pick(rng, [2000, 4000, 6000, 8000, 10000, 1200, 2400]);
  const pct = pick(rng, l.tier === 1 ? [10, 50] : [10, 20, 25, 50, 75]);
  const off = (price * pct) / 100;
  const value = ask === "off" ? off : price - off;
  return keypadAsk(rng, value / 100, ask === "off" ? "saleOff" : "salePrice", { price: money(price), pct }, `${pct}% × ${money(price)}`, { prefix: "$", dot: true, places: 2, maxLen: 7, spread: 5 });
}

function budget(rng: Rng, l: Level): Ask {
  const limit = pick(rng, [1000, 1500, 2000]);
  const sums = Array.from({ length: 6 }, () => limit + pick(rng, [-400, -250, -100, -50, 50, 100, 250, 400]) + ri(rng, 0, 2) * 5);
  const items = sums.map((s, i) => ({ id: String(i), label: money(s), ok: s <= limit }));
  if (!items.some((i) => i.ok)) items[0] = { ...items[0]!, label: money(limit - 100), ok: true };
  if (items.every((i) => i.ok)) items[1] = { ...items[1]!, label: money(limit + 100), ok: false };
  const good = items.filter((i) => i.ok).map((i) => i.id).sort();
  return {
    game: "catch",
    payload: { target: money(limit), items: items.map((i) => ({ id: i.id, label: i.label })) },
    correctId: good.join(","),
    options: opts([good.join(","), items.map((i) => i.id).sort().join(","), "0"]),
    prompt: "budget",
    vars: { limit: money(limit), tier: l.tier },
  };
}

function receipt(rng: Rng, l: Level): Ask {
  const lines = Array.from({ length: 5 }, (_, i) => {
    const qty = ri(rng, 2, 6);
    const each = ri(rng, 1, 9) * 50;
    const wrongLine = rng() < 0.4;
    const total = qty * each + (wrongLine ? pick(rng, [-100, 50, 100, 150]) : 0);
    return { id: String(i), label: `${qty} × ${money(each)} = ${money(total)}`, wrong: wrongLine };
  });
  if (!lines.some((x) => x.wrong)) {
    const m = lines[0]!;
    const [q, rest] = m.label.split(" × ") as [string, string];
    lines[0] = { id: "0", label: `${q} × ${rest.split(" = ")[0]} = ${money(Number(q) * 50 + 100)}`, wrong: true };
  }
  const bad = lines.filter((x) => x.wrong).map((x) => x.id).sort();
  return {
    game: "catch",
    payload: { target: "§o.slips", items: lines.map((x) => ({ id: x.id, label: x.label })) },
    correctId: bad.join(","),
    options: opts([bad.join(","), lines.map((x) => x.id).sort().join(","), "0"]),
    prompt: "receipt",
    vars: { tier: l.tier },
  };
}

function estimate(rng: Rng, l: Level, kind: "total" | "enough"): Ask {
  if (kind === "enough") {
    const est = ri(rng, 2, 9) * 10;
    const has = est + pick(rng, [-20, -10, 10, 20]);
    const ok = has >= est;
    return pickAsk(rng, ok ? "yes" : "no", [ok ? "no" : "yes"], "affordEstimate", { est: `$${est}`, has: `$${has}` }, undefined, (v) => `§o.${String(v)}`);
  }
  const a = ri(rng, 100, 599);
  const b = ri(rng, 100, 599);
  const right = Math.round(a / 100) + Math.round(b / 100);
  const wrong = wrongNumbers(rng, right, [right + 1, right - 1, Math.round((a + b) / 10) / 10], 3, 2, (v) => v > 0 && Number.isInteger(v));
  return pickAsk(rng, right, wrong, "estimateTotal", { a: money(a), b: money(b), tier: l.tier }, undefined, (v) => `$${v}`);
}

const STALLS = [
  { id: "fruit", icon: "🍎", label: "§o.stallFruit", items: ["🍎", "🍌", "🍓", "🍇"] },
  { id: "toys", icon: "🧸", label: "§o.stallToys", items: ["🧸", "⚽", "🚗", "🪁"] },
  { id: "bakery", icon: "🥖", label: "§o.stallBakery", items: ["🥖", "🥐", "🍪", "🎂"] },
];

function shopSort(rng: Rng, l: Level): Ask {
  const stalls = shuffle(rng, STALLS).slice(0, byTier(l.tier, 2, 3, 3));
  const items = shuffle(rng, stalls.flatMap((s) => s.items.slice(0, 2).map((i) => ({ i, s: s.id })))).slice(0, 5);
  const answer = items.map((x) => `${x.i}=${x.s}`).join(",");
  return {
    game: "sort",
    payload: { items: items.map((x) => ({ id: x.i, label: x.i })), bins: stalls.map((s) => ({ id: s.id, label: s.label, icon: s.icon })) },
    correctId: answer,
    options: opts([answer, items.map((x) => `${x.i}=${stalls[0]!.id}`).join(","), items.map((x) => `${x.i}=${stalls[1]!.id}`).join(",")]),
    prompt: "shopSort",
    vars: {},
  };
}

function snap(rng: Rng): Ask {
  const sets: [string, number][] = [["5", 5], ["2 + 2 + 1", 5], ["5 + 5", 10], ["10", 10], ["2 + 2", 4], ["2 + 1 + 1", 4], ["5 + 2", 7], ["5 + 1 + 1", 7], ["2 + 2 + 2", 6], ["5 + 1", 6]];
  const a = pick(rng, sets);
  const same = rng() < 0.5;
  const pool = sets.filter(([lab, v]) => lab !== a[0] && (same ? v === a[1] : v !== a[1]));
  const b = pick(rng, pool);
  return pickAsk(rng, same ? "yes" : "no", [same ? "no" : "yes"], "snap", {}, { kind: "text", text: `${a[0]}   =?   ${b[0]}` }, (v) => `§o.${String(v)}`);
}

const SYMBOLS: [string, string][] = [["euro", "€"], ["dollar", "$"], ["pound", "£"], ["yen", "¥"]];

function symbol(rng: Rng): Ask {
  const [name, sym] = pick(rng, SYMBOLS);
  const price = ri(rng, 2, 20);
  if (rng() < 0.5) return pickAsk(rng, sym, SYMBOLS.filter(([n]) => n !== name).map(([, s]) => s), "symbol", { $name: `cur.${name}` });
  return pickAsk(rng, `${sym}${price}`, SYMBOLS.filter(([n]) => n !== name).map(([, s]) => `${s}${price}`).slice(0, 3), "symbolPrice", { price, $name: `cur.${name}` });
}

/** Rolls one fresh Mintopia question. */
export function rollMintopia(spec: MonSpec, rng: Rng, l: Level): Ask {
  switch (spec.family) {
    case "coinMatch": return coinMatch(rng, l);
    case "coinShop": return coinShop(rng, l);
    case "coinPairs": return coinPairs(rng, l);
    case "pay": return pay(rng, l, spec.coins, spec.fewest === true, spec.one === true);
    case "purse": return purse(rng, l, spec.same === true, spec.typed === true);
    case "enough": return enough(rng, l);
    case "basket": return basket(rng, l, spec.items ?? 2, spec.dollars === true);
    case "change": return change(rng, l, spec.dollars === true);
    case "compare": return compare(rng, l);
    case "format": return format(rng, l, spec.kind);
    case "coinSet": return coinSet(rng, l);
    case "greedy": return greedy(rng);
    case "times": return times(rng, l);
    case "split": return split(rng, l);
    case "bestBuy": return bestBuy(rng);
    case "perUnit": return perUnit(rng, l);
    case "sale": return sale(rng, l, spec.ask ?? "sale");
    case "budget": return budget(rng, l);
    case "receipt": return receipt(rng, l);
    case "estimate": return estimate(rng, l, spec.kind);
    case "shopSort": return shopSort(rng, l);
    case "coinFree": return coinFree(rng, l);
    case "coinShelf": return coinShelf(rng, l);
    case "snap": return snap(rng);
    case "coinBelt": return coinBelt(rng, l);
    case "nameMoney": return nameMoney(rng, l);
    case "coinSwap": return coinSwap(rng, l);
    case "coinRace": return coinRace(rng, l);
    case "symbol": return symbol(rng);
    case "shopkeeper": return shopkeeper(rng, l);
  }
}

/** One game of this world. An activity imports it from here, so it only brings this world's rules with it. */
export const defineWorldGame = worldGameDefiner(rollMintopia);
