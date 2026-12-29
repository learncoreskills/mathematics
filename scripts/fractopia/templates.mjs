// Question families of Fractopia. Each template: { hints, labels, gen(r, lv, cfg) -> question | null }.
//   question = { prompt: {en,fr}, scene?, ids, correct, texts?, labelKeys?, feedback?, sig }
//   hints / labels: activity-level strings (feedback sentences, shared option names) as {en,fr}.
// `lv` runs 0..1 over the activity's tiers; `cfg` is the per-skill setting from spec.mjs.
import { FOODS, ITEMS, NAMES, T, eq, fracOf, fstr, gcd, int, lcm, mixed, options, pick, reduce, shuffle } from "./lib.mjs";

const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => String(a + i));
const food = (r) => pick(r, FOODS);
const scale = (lv, lo, hi) => Math.round(lo + (hi - lo) * lv);
/** The denominators allowed at level `lv`: always at least two, all of them at the top level. */
const densFor = (lv, dens) => dens.slice(0, Math.max(Math.min(2, dens.length), Math.ceil(dens.length * (0.4 + 0.6 * lv))));

/** Wrong numeric answers of an in-scene count get "too few" / "too many" feedback. */
function countFeedback(ids, correct) {
  const fb = {};
  for (const id of ids) if (id !== correct) fb[id] = Number(id) < Number(correct) ? "few" : "many";
  return fb;
}
const COUNT_HINTS = { few: T("Not enough yet. Look at the number again.", "Pas assez encore. Regarde encore le nombre."), many: T("That is too many. Look at the number again.", "C'est trop. Regarde encore le nombre.") };

// ---------------------------------------------------------------- K: fair and half
export const judgeFair = {
  hints: {
    unequal: T("Look closely: some slices are bigger than others, so it is not fair.", "Regarde bien : certaines parts sont plus grosses que d'autres, ce n'est pas juste."),
    equalOk: T("All the slices are the same size, so it is fair.", "Toutes les parts ont la même taille, c'est juste."),
  },
  labels: { fair: T("Fair", "Juste"), unfair: T("Not fair", "Pas juste") },
  gen(r, lv) {
    const f = food(r);
    const equal = r() < 0.5;
    const n = int(r, 2, scale(lv, 3, 6));
    let cuts;
    if (!equal) {
      const base = Array.from({ length: n - 1 }, (_, i) => (i + 1) / n);
      const shift = (r() < 0.5 ? -1 : 1) * (0.1 + r() * 0.06);
      const k = int(r, 0, n - 2);
      cuts = base.map((c, i) => (i === k ? Math.min(0.97, Math.max(0.03, c + shift)) : c));
      if (cuts.some((c, i) => i > 0 && c <= cuts[i - 1] + 0.05)) return null;
    }
    return {
      prompt: T(`Do all the friends get a fair share of ${f.the.en}?`, `Est-ce que tous les amis ont une part juste ${f.ofThe.fr} ?`),
      scene: { type: "fraction-slice", shape: f.shape, mode: "show", parts: n, ...(cuts ? { cuts } : {}) },
      ids: ["fair", "unfair"],
      labelKeys: ["fair", "unfair"],
      correct: equal ? "fair" : "unfair",
      feedback: equal ? { unfair: "equalOk" } : { fair: "unequal" },
      sig: `${f.the.en}${n}${equal}${(cuts ?? []).map((c) => c.toFixed(2))}`,
    };
  },
};

export const halfOrNot = {
  hints: {
    unequal: T("The two parts are not the same size, so the coloured part is not a half.", "Les deux parts n'ont pas la même taille, la partie coloriée n'est pas une moitié."),
    equalOk: T("Two equal parts: each one is a half.", "Deux parts égales : chacune est une moitié."),
  },
  labels: { yes: T("Yes, a half", "Oui, une moitié"), no: T("No", "Non") },
  gen(r) {
    const f = food(r);
    const half = r() < 0.5;
    const c = (r() < 0.5 ? 0.22 : 0.7) + r() * 0.08;
    return {
      prompt: T(`Is the coloured part half of ${f.the.en}?`, `La partie coloriée est-elle la moitié ${f.ofThe.fr} ?`),
      scene: { type: "fraction-slice", shape: f.shape, mode: "show", parts: 2, shaded: [0], ...(half ? {} : { cuts: [Number(c.toFixed(2))] }) },
      ids: ["yes", "no"],
      labelKeys: ["yes", "no"],
      correct: half ? "yes" : "no",
      feedback: half ? { no: "equalOk" } : { yes: "unequal" },
      sig: `${f.the.en}${half}${c.toFixed(2)}`,
    };
  },
};

// ---------------------------------------------------------------- cutting and colouring
export const cut = {
  hints: COUNT_HINTS,
  labels: {},
  gen(r, lv) {
    const f = food(r);
    const n = int(r, 2, scale(lv, 4, 10));
    const name = pick(r, NAMES);
    return {
      prompt: T(`Cut ${f.the.en} into equal slices for ${n} friends. One slice each!`, `Coupe ${f.the.fr} en parts égales pour ${n} amis. Une part chacun !`),
      scene: { type: "fraction-slice", shape: f.shape, mode: "cut", parts: 1 },
      ids: range(1, 12),
      correct: String(n),
      feedback: countFeedback(range(1, 12), String(n)),
      sig: `${f.the.en}${n}${name}`,
    };
  },
};

const PART = { 2: T("a half", "une moitié"), 3: T("a third", "un tiers"), 4: T("a quarter", "un quart"), 5: T("a fifth", "un cinquième"), 6: T("a sixth", "un sixième"), 8: T("an eighth", "un huitième") };
export const shade = {
  hints: COUNT_HINTS,
  labels: {},
  gen(r, lv, cfg) {
    const f = food(r);
    const dens = cfg.dens ?? [2, 4];
    const n = pick(r, densFor(lv, dens));
    const kmax = cfg.kmax === "all" ? n - 1 : Math.min(cfg.kmax ?? 1, n - 1);
    const k = int(r, 1, Math.max(1, kmax));
    const named = k === 1 && PART[n] !== undefined && cfg.named !== false;
    const prompt = named
      ? T(`Colour ${PART[n].en} of ${f.the.en}.`, `Colorie ${PART[n].fr} ${f.ofThe.fr}.`)
      : T(`Colour ${k}/${n} of ${f.the.en}.`, `Colorie ${k}/${n} ${f.ofThe.fr}.`);
    const ids = range(1, n);
    return {
      prompt,
      scene: { type: "fraction-slice", shape: f.shape, mode: "shade", parts: n, emoji: f.emoji },
      ids,
      correct: String(k),
      feedback: countFeedback(ids, String(k)),
      sig: `${f.the.en}${k}/${n}`,
    };
  },
};

// ---------------------------------------------------------------- reading a picture
export const nameIt = {
  hints: { word: T("Count how many equal slices make the whole: that gives the name.", "Compte combien de parts égales font le tout : cela donne le nom.") },
  labels: { half: T("Half", "Moitié"), third: T("Third", "Tiers"), quarter: T("Quarter", "Quart"), fifth: T("Fifth", "Cinquième") },
  gen(r, lv) {
    const f = food(r);
    const n = pick(r, [2, 3, 4, 5].slice(0, scale(lv, 3, 4)));
    const key = ["", "", "half", "third", "quarter", "fifth"][n];
    const ids = shuffle(r, ["half", "third", "quarter", "fifth"].slice(0, scale(lv, 3, 4)));
    if (!ids.includes(key)) return null;
    return {
      prompt: T(`One slice of ${f.the.en} is coloured. What is it called?`, `Une part ${f.ofThe.fr} est coloriée. Comment s'appelle-t-elle ?`),
      scene: { type: "fraction-slice", shape: f.shape, mode: "show", parts: n, shaded: [0] },
      ids,
      labelKeys: ids,
      correct: key,
      feedback: Object.fromEntries(ids.filter((i) => i !== key).map((i) => [i, "word"])),
      sig: `${f.the.en}${n}${ids.join("")}`,
    };
  },
};

export const readFraction = {
  hints: {
    rest: T("That is the part that is NOT coloured. Count the coloured slices on top.", "C'est la partie qui n'est PAS coloriée. Compte les parts coloriées en haut."),
    read: T("The bottom number counts all the slices; the top number counts the coloured ones.", "Le nombre du bas compte toutes les parts ; celui du haut compte les parts coloriées."),
  },
  labels: {},
  gen(r, lv, cfg) {
    const f = food(r);
    const dens = cfg.dens ?? [2, 3, 4];
    const n = pick(r, densFor(lv, dens));
    const k = cfg.unit ? 1 : int(r, 1, n - 1);
    const correct = `${k}/${n}`;
    const opts = options(correct, shuffle(r, [`${n - k}/${n}`, `${k}/${n + 1}`, `${n}/${k}`, `${k + 1}/${n}`, `${k}/${n - 1}`]), 4, (a, b) => a === b || eq(parse(a), parse(b)));
    if (!opts) return null;
    const ids = shuffle(r, opts);
    const rest = `${n - k}/${n}`;
    return {
      prompt: cfg.unit ? T(`One slice of ${f.the.en} is coloured. What fraction is that?`, `Une part ${f.ofThe.fr} est coloriée. Quelle fraction est-ce ?`) : T(`What fraction of ${f.the.en} is coloured?`, `Quelle fraction ${f.ofThe.fr} est coloriée ?`),
      scene: { type: "fraction-slice", shape: f.shape, mode: "show", parts: n, shaded: Array.from({ length: k }, (_, i) => i), emoji: f.emoji },
      ids,
      correct,
      feedback: Object.fromEntries(ids.filter((i) => i !== correct).map((i) => [i, i === rest ? "rest" : "read"])),
      sig: `${f.the.en}${correct}`,
    };
  },
};
const parse = (s) => {
  const [n, d] = s.split("/").map(Number);
  return { n, d };
};

// ---------------------------------------------------------------- fraction of a set
export const ofSet = {
  hints: { groups: T("First share the set into equal groups, then count the groups you need.", "Partage d'abord l'ensemble en groupes égaux, puis compte les groupes dont tu as besoin.") },
  labels: {},
  gen(r, lv, cfg) {
    const kinds = cfg.kinds ?? [[1, 2]];
    const [k, n] = pick(r, kinds.slice(0, Math.max(1, Math.ceil(kinds.length * (0.5 + lv * 0.5)))));
    const unit = int(r, 1, scale(lv, 4, cfg.maxUnit ?? 6));
    const total = unit * n;
    if (total > 36) return null;
    const it = pick(r, ITEMS);
    const correct = unit * k;
    const opts = options(String(correct), [String(unit), String(total - correct), String(correct + unit), String(correct + 1), String(Math.max(1, correct - 1)), String(total)], 4);
    if (!opts) return null;
    const w = fracOf(k, n);
    return {
      prompt: T(`How many is ${w.en} ${total} ${it.en}?`, `Combien font ${w.fr} ${total} ${it.fr} ?`),
      scene: { type: "counters", groups: [{ emoji: it.emoji, count: total }], layout: "scatter", layoutSeed: 1000 + total * 7 + n },
      ids: shuffle(r, opts),
      correct: String(correct),
      feedback: Object.fromEntries(opts.slice(1).map((o) => [o, "groups"])),
      sig: `${k}/${n}of${total}${it.en}`,
    };
  },
};

// ---------------------------------------------------------------- the ruler
export const rulerPlace = {
  hints: { few: T("The bunny hopped too short. Count the steps again.", "Le lapin n'a pas assez sauté. Recompte les pas."), many: T("The bunny hopped too far. Count the steps again.", "Le lapin a sauté trop loin. Recompte les pas.") },
  labels: {},
  gen(r, lv, cfg) {
    const dens = cfg.dens ?? [2, 4];
    const den = pick(r, densFor(lv, dens));
    const pal = pick(r, ["🐰", "🐸", "🦘"]);
    const max = cfg.max?.length ? int(r, cfg.max[0], cfg.max[1]) : 1;
    const total = max * den;
    const i = int(r, 1, total);
    const label = (idx) => (cfg.improper && idx % den !== 0 ? `${idx}/${den}` : tick(idx, den));
    const ids = range(0, total);
    let prompt;
    if (cfg.count) {
      const start = int(r, 0, Math.max(0, total - 4));
      const seq = [start, start + 1, start + 2].map((x) => tick(x, den));
      const target = start + 3;
      if (target > total) return null;
      return {
        prompt: T(`Count in ${den === 2 ? "halves" : den === 4 ? "quarters" : "steps"}: ${seq.join(", ")}, … Hop to the next one.`, `Compte de ${den === 2 ? "demi en demi" : den === 4 ? "quart en quart" : "pas en pas"} : ${seq.join(", ")}, … Saute au suivant.`),
        scene: { type: "fraction-ruler", mode: "place", max, den, labels: cfg.labels ?? "wholes", emoji: pal },
        ids,
        correct: String(target),
        feedback: countFeedback(ids, String(target)),
        sig: `count${den}${start}${max}${pal}`,
      };
    }
    prompt = T(`Hop to ${label(i)}.`, `Saute jusqu'à ${label(i)}.`);
    return {
      prompt,
      scene: { type: "fraction-ruler", mode: "place", max, den, labels: cfg.labels ?? "wholes", emoji: pal },
      ids,
      correct: String(i),
      feedback: countFeedback(ids, String(i)),
      sig: `hop${den}${max}${i}${cfg.improper ?? ""}${pal}`,
    };
  },
};
function tick(i, den) {
  const w = Math.floor(i / den);
  const rest = i % den;
  return rest === 0 ? String(w) : w === 0 ? `${rest}/${den}` : `${w} ${rest}/${den}`;
}

// ---------------------------------------------------------------- the wall
export const wallMatch = {
  hints: { few: T("Not enough bricks yet: keep filling until the rows line up.", "Pas encore assez de briques : continue jusqu'à ce que les rangées s'alignent."), many: T("Too many bricks: the new row sticks out past the first one.", "Trop de briques : la nouvelle rangée dépasse la première.") },
  labels: {},
  gen(r, lv, cfg) {
    const pairs = cfg.pairs ?? [[2, 4]];
    const [d, e] = pick(r, pairs.slice(0, Math.max(1, Math.ceil(pairs.length * (0.4 + lv * 0.6)))));
    const nmax = d > 1 ? d - 1 : 1;
    let n = int(r, 1, nmax);
    if (e < d) n = (d / e) * int(r, 1, Math.max(1, Math.floor(e - 1)));
    const m = (n * e) / d;
    if (!Number.isInteger(m) || m < 1 || m > e) return null;
    const bonus = pick(r, cfg.extraPool ?? [[], [1]]);
    const rows = [...new Set([...(cfg.extra ?? []), ...bonus, d, e])].sort((a, b) => a - b);
    const ids = range(1, e);
    return {
      prompt: T(`Fill the row of 1/${e} bricks so it is as long as ${n}/${d}.`, `Remplis la rangée de briques 1/${e} pour qu'elle soit aussi longue que ${n}/${d}.`),
      scene: { type: "fraction-wall", mode: "match", rows, source: { n, d }, answerRow: e },
      ids,
      correct: String(m),
      feedback: countFeedback(ids, String(m)),
      sig: `${n}/${d}to${e}r${rows.join()}`,
    };
  },
};

export const wallCompare = {
  hints: {
    d: T("Same-size slices: the fraction with more slices is bigger.", "Des parts de même taille : la fraction avec plus de parts est plus grande."),
    n: T("The same number of slices: a bigger bottom number means smaller slices.", "Le même nombre de parts : un nombre du bas plus grand donne des parts plus petites."),
    u: T("Compare the coloured bars: the longer coloured bar is the bigger fraction.", "Compare les barres coloriées : la barre coloriée la plus longue est la plus grande fraction."),
    x: T("Cross-multiply: compare a × d with b × c, or compare the bars.", "Fais le produit en croix : compare a × d avec b × c, ou compare les barres."),
  },
  labels: {},
  gen(r, lv, cfg) {
    const kind = cfg.kinds ? pick(r, cfg.kinds) : "d";
    const dmax = scale(lv, cfg.dmax?.[0] ?? 6, cfg.dmax?.[1] ?? 12);
    let a, b;
    if (kind === "d") {
      const d = int(r, 3, dmax);
      const n1 = int(r, 1, d - 1);
      const n2 = int(r, 1, d - 1);
      a = { n: n1, d };
      b = { n: n2, d };
    } else if (kind === "n") {
      const n = int(r, 1, 3);
      a = { n, d: int(r, n + 1, dmax) };
      b = { n, d: int(r, n + 1, dmax) };
    } else {
      const d1 = int(r, 2, dmax);
      const d2 = int(r, 2, dmax);
      a = { n: int(r, 1, d1 - 1), d: d1 };
      b = { n: int(r, 1, d2 - 1), d: d2 };
    }
    if (eq(a, b) || a.d === 1 || b.d === 1) return null;
    const ask = cfg.ask ?? (lv > 0.4 && r() < 0.35 ? "smaller" : "bigger");
    const aBig = a.n * b.d > b.n * a.d;
    const correct = (ask === "bigger") === aBig ? "a" : "b";
    return {
      prompt: ask === "bigger" ? T("Which fraction is bigger? Tap its bar.", "Quelle fraction est la plus grande ? Touche sa barre.") : T("Which fraction is smaller? Tap its bar.", "Quelle fraction est la plus petite ? Touche sa barre."),
      scene: { type: "fraction-wall", mode: "compare", rows: [], compare: [a, b], ask },
      ids: ["a", "b"],
      texts: [`${a.n}/${a.d}`, `${b.n}/${b.d}`],
      correct,
      feedback: { [correct === "a" ? "b" : "a"]: cfg.cross ? "x" : kind },
      sig: `${a.n}/${a.d}${b.n}/${b.d}${ask}`,
    };
  },
};

export const wallAddSub = {
  hints: { add: T("Join the bricks: add the tops, keep the bottom number.", "Joins les briques : additionne les nombres du haut, garde celui du bas."), sub: T("Take the bricks away: subtract the tops, keep the bottom number.", "Enlève les briques : soustrais les nombres du haut, garde celui du bas.") },
  labels: {},
  gen(r, lv, cfg) {
    const lo = cfg.dlo ?? 4;
    const d = int(r, lo, Math.max(lo + 2, scale(lv, lo + 2, cfg.dhi ?? 12)));
    const subtract = cfg.mode === "sub" || (cfg.mode === "mix" && r() < 0.5);
    const pizza = cfg.story;
    const f = food(r);
    const name = pick(r, NAMES);
    let a, b, correct, prompt, sceneWall, shaded;
    if (!subtract) {
      a = int(r, 1, d - 2);
      b = int(r, 1, d - a);
      correct = { n: a + b, d };
      prompt = pizza ? T(`${name} eats ${a}/${d} of ${f.the.en}, then ${b}/${d} more. How much has ${name} eaten?`, `${name} mange ${a}/${d} ${f.ofThe.fr}, puis encore ${b}/${d}. Combien a-t-il mangé en tout ?`) : T(`${a}/${d} + ${b}/${d} = ?`, `${a}/${d} + ${b}/${d} = ?`);
      sceneWall = { groupA: Array.from({ length: a }, (_, i) => `${d}:${i}`), groupB: Array.from({ length: b }, (_, i) => `${d}:${a + i}`) };
      shaded = Array.from({ length: a }, (_, i) => i);
    } else {
      const n = int(r, 3, d);
      b = int(r, 1, n - 1);
      a = n - b;
      correct = { n: a, d };
      prompt = pizza ? T(`${f.a.en} has ${n}/${d} left. ${name} takes ${b}/${d}. How much is left?`, `Il reste ${n}/${d} ${f.ofThe.fr}. ${name} en prend ${b}/${d}. Combien en reste-t-il ?`) : T(`${n}/${d} − ${b}/${d} = ?`, `${n}/${d} − ${b}/${d} = ?`);
      sceneWall = { groupA: Array.from({ length: a }, (_, i) => `${d}:${i}`), groupB: Array.from({ length: b }, (_, i) => `${d}:${a + i}`) };
      shaded = Array.from({ length: n }, (_, i) => i);
    }
    const c = fstr(correct);
    const wrongs = subtract ? [`${a + b + b}/${d}`, `${a}/${d * 2}`, `${a + 1}/${d}`, `${b}/${d}`, `${a}/${d + 1}`] : [`${a + b}/${d * 2}`, `${a + b + 1}/${d}`, `${Math.abs(a - b) || a + 2}/${d}`, `${a + b}/${d + 1}`, `${a * b}/${d}`];
    const opts = options(c, wrongs, 4, (x, y) => x === y || eq(parse(x), parse(y)));
    if (!opts) return null;
    const scene = pizza ? { type: "fraction-slice", shape: f.shape, mode: "show", parts: d, shaded, emoji: f.emoji } : { type: "fraction-wall", mode: "show", rows: [d], ...sceneWall };
    return {
      prompt,
      scene,
      ids: shuffle(r, opts),
      correct: c,
      feedback: Object.fromEntries(opts.slice(1).map((o) => [o, subtract ? "sub" : "add"])),
      sig: `${subtract}${a}${b}${d}${pizza ?? ""}`,
    };
  },
};

export const wallUnlike = {
  hints: { common: T("Make the bricks the same size first: use a row both fractions fit into.", "Rends d'abord les briques de même taille : utilise une rangée qui convient aux deux fractions."), sum: T("Change both fractions to the same bottom number, then add the tops.", "Transforme les deux fractions pour avoir le même nombre du bas, puis additionne les nombres du haut.") },
  labels: {},
  gen(r, lv, cfg) {
    const pairs = cfg.pairs ?? [[2, 4]];
    const [d, e] = pick(r, pairs.slice(0, Math.max(1, Math.ceil(pairs.length * (0.4 + lv * 0.6)))));
    const L = lcm(d, e);
    if (cfg.ask === "common") {
      const ids = options(String(L), [String(d * e !== L ? d * e : L + d), String(d + e), String(Math.max(d, e) === L ? L * 2 : Math.max(d, e)), String(L + Math.min(d, e))], 4);
      if (!ids) return null;
      const a = int(r, 1, d - 1);
      const b = int(r, 1, e - 1);
      return {
        prompt: T(`What is the smallest common denominator for ${a}/${d} and ${b}/${e}?`, `Quel est le plus petit dénominateur commun de ${a}/${d} et ${b}/${e} ?`),
        scene: { type: "fraction-wall", mode: "show", rows: [...new Set([d, e, L])].sort((x, y) => x - y), groupA: Array.from({ length: a }, (_, i) => `${d}:${i}`), groupB: Array.from({ length: b }, (_, i) => `${e}:${i}`) },
        ids: shuffle(r, ids),
        correct: String(L),
        feedback: Object.fromEntries(ids.slice(1).map((o) => [o, "common"])),
        sig: `c${a}/${d}${b}/${e}`,
      };
    }
    const subtract = cfg.mode === "sub" || (cfg.mode === "mix" && r() < 0.5);
    let a = int(r, 1, d - 1);
    let b = int(r, 1, e - 1);
    const x = (a * L) / d;
    const y = (b * L) / e;
    if (subtract && x <= y) {
      return null;
    }
    const res = reduce(subtract ? x - y : x + y, L);
    if (res.n <= 0) return null;
    const c = fstr(res);
    const op = subtract ? "−" : "+";
    const wrongs = [`${subtract ? Math.abs(a - b) || 1 : a + b}/${subtract ? Math.max(d, e) : d + e}`, `${subtract ? x - y : x + y}/${L * 2}`, fstr(reduce((subtract ? x - y : x + y) + 1, L)), fstr(reduce(subtract ? a * e - b * d : a * e + b * d, d * e + 1))];
    const opts = options(c, wrongs, 4, (p, q) => p === q || eq(parse(p.includes("/") ? p : `${p}/1`), parse(q.includes("/") ? q : `${q}/1`)));
    if (!opts) return null;
    return {
      prompt: T(`${a}/${d} ${op} ${b}/${e} = ?  (give the answer in simplest form)`, `${a}/${d} ${op} ${b}/${e} = ?  (donne la réponse la plus simple)`),
      scene: { type: "fraction-wall", mode: "show", rows: [...new Set([d, e, L])].sort((p, q) => p - q), groupA: Array.from({ length: a }, (_, i) => `${d}:${i}`), groupB: Array.from({ length: b }, (_, i) => `${e}:${i}`) },
      ids: shuffle(r, opts),
      correct: c,
      feedback: Object.fromEntries(opts.slice(1).map((o) => [o, "sum"])),
      sig: `u${a}/${d}${op}${b}/${e}`,
    };
  },
};

// ---------------------------------------------------------------- beyond one whole
export const beyondOne = {
  hints: { whole: T("Count all the slices in every pizza, then see how many make a whole.", "Compte toutes les parts de chaque pizza, puis vois combien font un tout."), form: T("The whole part counts full pizzas; the fraction part counts the slices left over.", "La partie entière compte les pizzas pleines ; la partie fractionnaire compte les parts restantes.") },
  labels: {},
  gen(r, lv, cfg) {
    const f = food(r);
    const d = int(r, 2, scale(lv, 4, 8));
    const mode = cfg.mode;
    if (mode === "wholeAsFraction") {
      const w = int(r, 2, scale(lv, 3, 5));
      const correct = w * d;
      const opts = options(String(correct), [String(w + d), String(d), String(correct + 1), String(correct - 1), String(w)], 4);
      if (!opts) return null;
      return {
        prompt: T(`${w} whole ${f.pl.en}, each cut into ${d} slices. How many slices are there altogether?`, `${w} ${f.pl.fr} entières, coupées chacune en ${d} parts. Combien de parts y a-t-il en tout ?`),
        scene: { type: "fraction-slice", shape: f.shape, mode: "show", parts: d, wholes: w, shaded: Array.from({ length: w * d }, (_, i) => i) },
        ids: shuffle(r, opts),
        correct: String(correct),
        feedback: Object.fromEntries(opts.slice(1).map((o) => [o, "whole"])),
        sig: `waf${w}${d}${f.the.en}`,
      };
    }
    if (mode === "division") {
      const q = int(r, 3, scale(lv, 5, 9));
      const p = lv > 0.6 && r() < 0.4 ? q + int(r, 1, q - 1) : int(r, 2, q - 1);
      const g = gcd(p, q);
      const correct = `${p / g}/${q / g}`;
      const opts = options(correct, [`${q / g}/${p / g}`, `1/${q}`, `${p}/${p + q}`, `${p}/${q + 1}`], 4, (x, y) => x === y);
      if (!opts) return null;
      return {
        prompt: T(`${p} ${f.pl.en} are shared fairly between ${q} friends. How much does each friend get?`, `${p} ${f.pl.fr} sont partagées équitablement entre ${q} amis. Combien chaque ami reçoit-il ?`),
        scene: { type: "fraction-slice", shape: f.shape, mode: "show", parts: q, wholes: Math.min(p, 4) },
        ids: shuffle(r, opts),
        correct,
        feedback: Object.fromEntries(opts.slice(1).map((o) => [o, "whole"])),
        sig: `div${p}/${q}${f.the.en}`,
      };
    }
    // mixed <-> improper (also "beyond one whole" story)
    const w = mode === "beyond" ? int(r, 2, 3) : int(r, 1, scale(lv, 2, 3));
    const rest = int(r, 1, d - 1);
    const s = w * d + rest;
    const toMixed = mode === "toMixed" ? true : mode === "beyond" ? false : r() < 0.5;
    const mix = `${w} ${rest}/${d}`;
    const imp = `${s}/${d}`;
    const scene = { type: "fraction-slice", shape: f.shape, mode: "show", parts: d, wholes: w + 1, shaded: Array.from({ length: s }, (_, i) => i), emoji: f.emoji };
    if (toMixed) {
      const opts = options(mix, [`${w + 1} ${rest}/${d}`, `${w} ${d - rest}/${d}`, `${rest} ${w}/${d}`, `${w} ${rest}/${d + 1}`], 4);
      if (!opts) return null;
      return { prompt: T(`The picture shows ${imp}. Write it as a mixed number.`, `Le dessin montre ${imp}. Écris-le sous forme de nombre mixte.`), scene, ids: shuffle(r, opts), correct: mix, feedback: Object.fromEntries(opts.slice(1).map((o) => [o, "form"])), sig: `m${imp}` };
    }
    const opts = options(imp, [`${w + rest}/${d}`, `${w * rest}/${d}`, `${s + 1}/${d}`, `${s}/${d * 2}`], 4, (x, y) => x === y);
    if (!opts) return null;
    const name = pick(r, NAMES);
    return {
      prompt: mode === "beyond" ? T(`${name} ate ${w} whole ${f.pl.en} (each cut into ${d} slices) and then ${rest}/${d} more. Write the total as an improper fraction.`, `${name} a mangé ${w} ${f.pl.fr} entières (coupées chacune en ${d} parts), puis encore ${rest}/${d}. Écris le total sous forme de fraction impropre.`) : T(`Write ${mix} as an improper fraction.`, `Écris ${mix} sous forme de fraction impropre.`),
      scene,
      ids: shuffle(r, opts),
      correct: imp,
      feedback: Object.fromEntries(opts.slice(1).map((o) => [o, "form"])),
      sig: `i${mix}${mode}`,
    };
  },
};

// ---------------------------------------------------------------- tenths and hundredths
export const tenthHundredth = {
  hints: { think: T("One tenth is cut into 10 smaller pieces: that is 10 hundredths.", "Un dixième se coupe en 10 petits morceaux : cela fait 10 centièmes.") },
  labels: {},
  gen(r, lv, cfg) {
    const f = food(r);
    if (cfg.count) {
      const start = int(r, 1, 95);
      const ids = options(`${start + 3}/100`, [`${start + 3}/10`, `${start + 4}/100`, `${start + 2}/100`, `${start + 30}/100`], 4);
      if (!ids) return null;
      return {
        prompt: T(`Count in hundredths: ${start}/100, ${start + 1}/100, ${start + 2}/100, … What comes next?`, `Compte en centièmes : ${start}/100, ${start + 1}/100, ${start + 2}/100, … Quel est le suivant ?`),
        scene: { type: "fraction-slice", shape: "bar", mode: "show", parts: 10, shaded: [0] },
        ids: shuffle(r, ids),
        correct: `${start + 3}/100`,
        feedback: Object.fromEntries(ids.slice(1).map((o) => [o, "think"])),
        sig: `h${start}`,
      };
    }
    const k = int(r, 1, 9);
    const opts = options(String(k * 10), [String(k), String(k * 100), String(k + 10), String(k * 10 + 10)], 4);
    if (!opts) return null;
    return {
      prompt: T(`${k}/10 of the bar is coloured. That is the same as how many hundredths?`, `${k}/10 de la barre est colorié. Cela fait combien de centièmes ?`),
      scene: { type: "fraction-slice", shape: "bar", mode: "show", parts: 10, shaded: Array.from({ length: k }, (_, i) => i), emoji: f.emoji },
      ids: shuffle(r, opts),
      correct: String(k * 10),
      texts: undefined,
      feedback: Object.fromEntries(opts.slice(1).map((o) => [o, "think"])),
      sig: `th${k}`,
    };
  },
};

// ---------------------------------------------------------------- symbols: simplify, benchmark, decompose
export const simplify = {
  hints: { keep: T("Divide the top and the bottom by the same number until you cannot any more.", "Divise le haut et le bas par le même nombre jusqu'à ne plus pouvoir."), same: T("That is not simplified: the top and bottom still share a factor.", "Ce n'est pas simplifié : le haut et le bas ont encore un facteur commun.") },
  labels: {},
  gen(r, lv) {
    const g = pick(r, [2, 3, 4, 5, 6, 8].slice(0, scale(lv, 3, 6)));
    const n0 = int(r, 1, 7);
    const d0 = int(r, n0 + 1, 9);
    if (gcd(n0, d0) !== 1) return null;
    const n = n0 * g;
    const d = d0 * g;
    const c = `${n0}/${d0}`;
    const half = g % 2 === 0 && g > 2 ? `${n / 2}/${d / 2}` : g > 3 && g % 3 === 0 ? `${n / 3}/${d / 3}` : null;
    const opts = options(c, [half, `${n}/${d}`, `${d0}/${n0}`, `${n0 + 1}/${d0 + 1}`], 4, (x, y) => x === y);
    if (!opts) return null;
    return {
      prompt: T(`Simplify ${n}/${d} as far as you can.`, `Simplifie ${n}/${d} autant que possible.`),
      scene: d <= 12 ? { type: "fraction-slice", shape: "bar", mode: "show", parts: d, shaded: Array.from({ length: n }, (_, i) => i) } : undefined,
      ids: shuffle(r, opts),
      correct: c,
      feedback: Object.fromEntries(opts.slice(1).map((o) => [o, o === `${n}/${d}` ? "same" : "keep"])),
      sig: `s${n}/${d}`,
    };
  },
};

export const benchmark = {
  hints: { bench: T("Half of all the slices is the benchmark: compare the coloured slices with it.", "La moitié de toutes les parts sert de repère : compare les parts coloriées avec elle.") },
  labels: { less: T("Less than half", "Moins que la moitié"), equal: T("Exactly half", "Exactement la moitié"), more: T("More than half", "Plus que la moitié") },
  gen(r, lv) {
    const f = food(r);
    const d = int(r, 3, scale(lv, 8, 12));
    const n = int(r, 1, d - 1);
    const correct = 2 * n < d ? "less" : 2 * n === d ? "equal" : "more";
    return {
      prompt: T(`${n}/${d} of ${f.the.en} is coloured. Compare it with half.`, `${n}/${d} ${f.ofThe.fr} est colorié. Compare-le avec la moitié.`),
      scene: { type: "fraction-slice", shape: f.shape, mode: "show", parts: d, shaded: Array.from({ length: n }, (_, i) => i) },
      ids: ["less", "equal", "more"],
      labelKeys: ["less", "equal", "more"],
      correct,
      feedback: Object.fromEntries(["less", "equal", "more"].filter((i) => i !== correct).map((i) => [i, "bench"])),
      sig: `b${n}/${d}${f.the.en}`,
    };
  },
};

export const decompose = {
  hints: { part: T("The two parts must add up to the whole fraction. Subtract the part you know.", "Les deux parties doivent faire la fraction entière. Soustrais la partie que tu connais.") },
  labels: {},
  gen(r, lv) {
    const d = int(r, 4, scale(lv, 8, 12));
    const n = int(r, 3, d - 1);
    const a = int(r, 1, n - 1);
    const c = `${n - a}/${d}`;
    const opts = options(c, [`${n + a}/${d}`, `${n - a}/${d * 2}`, `${a}/${d}`, `${n - a + 1}/${d}`], 4, (x, y) => x === y);
    if (!opts) return null;
    return {
      prompt: T(`${n}/${d} = ${a}/${d} + ?`, `${n}/${d} = ${a}/${d} + ?`),
      scene: { type: "fraction-wall", mode: "show", rows: [d], groupA: Array.from({ length: a }, (_, i) => `${d}:${i}`) },
      ids: shuffle(r, opts),
      correct: c,
      feedback: Object.fromEntries(opts.slice(1).map((o) => [o, "part"])),
      sig: `d${n}/${d}${a}`,
    };
  },
};

// ---------------------------------------------------------------- arithmetic stories
const INGREDIENTS = [
  [T("flour", "farine"), T("sugar", "sucre"), T("milk", "lait")],
  [T("oats", "flocons d'avoine"), T("honey", "miel"), T("water", "eau")],
];
export const mixedAdd = {
  hints: { carry: T("Add the whole numbers and the fractions separately, then carry any whole you make.", "Additionne séparément les entiers et les fractions, puis reporte l'entier formé."), common: T("Give both fractions the same bottom number before you add.", "Donne le même nombre du bas aux deux fractions avant d'additionner.") },
  labels: {},
  gen(r, lv, cfg) {
    const pairs = cfg.pairs ?? [[4, 4]];
    const [d, e] = pick(r, pairs.slice(0, Math.max(1, Math.ceil(pairs.length * (0.4 + lv * 0.6)))));
    const w1 = int(r, 1, 3);
    const w2 = int(r, 1, 3);
    const n1 = int(r, 1, d - 1);
    const n2 = int(r, 1, e - 1);
    const L = lcm(d, e);
    const total = (w1 + w2) * L + (n1 * L) / d + (n2 * L) / e;
    const red = reduce(total, L);
    const ans = mixed(red.n, red.d);
    const ing = pick(r, INGREDIENTS);
    const wrongs = [mixed((w1 + w2) * (d + e) + n1 + n2, d + e), mixed(red.n + 1, red.d), mixed((w1 + w2) * L + Math.max(n1, n2), L), mixed(Math.max(0, red.n - red.d), red.d)];
    const opts = options(ans, wrongs, 4);
    if (!opts) return null;
    return {
      prompt: T(`A recipe uses ${w1} ${n1}/${d} cups of ${ing[0].en} and ${w2} ${n2}/${e} cups of ${ing[1].en}. How many cups is that in all?`, `Une recette utilise ${w1} ${n1}/${d} tasses de ${ing[0].fr} et ${w2} ${n2}/${e} tasses de ${ing[1].fr}. Combien de tasses cela fait-il en tout ?`),
      ids: shuffle(r, opts),
      correct: ans,
      feedback: Object.fromEntries(opts.slice(1).map((o) => [o, d === e ? "carry" : "common"])),
      sig: `ma${w1}${n1}/${d}${w2}${n2}/${e}`,
    };
  },
};

export const multWhole = {
  hints: { times: T("Multiply the top number by the whole number and keep the bottom number.", "Multiplie le nombre du haut par l'entier et garde le nombre du bas.") },
  labels: {},
  gen(r, lv) {
    const f = food(r);
    const d = int(r, 3, scale(lv, 5, 9));
    const k = int(r, 1, d - 1);
    const w = int(r, 2, scale(lv, 4, 6));
    const p = k * w;
    const c = `${p}/${d}`;
    const opts = options(c, [`${k}/${d * w}`, `${p}/${d * w}`, `${k + w}/${d}`, `${p + 1}/${d}`], 4, (x, y) => x === y || eq(parse(x), parse(y)));
    if (!opts) return null;
    return {
      prompt: T(`${w} friends each eat ${k}/${d} of ${f.a.en}. How much is eaten in all?`, `${w} amis mangent chacun ${k}/${d} ${f.ofThe.fr.replace("de la", "d'une").replace("du", "d'un")}. Combien est mangé en tout ?`),
      scene: { type: "fraction-slice", shape: f.shape, mode: "show", parts: d, shaded: Array.from({ length: k }, (_, i) => i), emoji: f.emoji },
      ids: shuffle(r, opts),
      correct: c,
      feedback: Object.fromEntries(opts.slice(1).map((o) => [o, "times"])),
      sig: `mw${w}x${k}/${d}${f.the.en}`,
    };
  },
};

export const fracOfFrac = {
  hints: { area: T("Multiply the tops and multiply the bottoms. Check with the picture.", "Multiplie les nombres du haut, puis ceux du bas. Vérifie avec le dessin.") },
  labels: {},
  gen(r, lv) {
    const f = food(r);
    const b = int(r, 2, scale(lv, 4, 8));
    const a = int(r, 1, b - 1);
    const d = int(r, 2, scale(lv, 4, 6));
    const c = int(r, 1, d - 1);
    const res = reduce(a * c, b * d);
    const ans = fstr(res);
    const opts = options(ans, [fstr(reduce(a + c, b + d)), fstr(reduce(a * c, b + d)), fstr(reduce(a * d, b * c)), fstr(reduce(a * c + 1, b * d))], 4, (x, y) => eq(parse(x.includes("/") ? x : `${x}/1`), parse(y.includes("/") ? y : `${y}/1`)));
    if (!opts) return null;
    return {
      prompt: T(`${c}/${d} of ${a}/${b} of ${f.the.en}. What fraction of the whole is that?`, `${c}/${d} de ${a}/${b} ${f.ofThe.fr}. Quelle fraction du tout est-ce ?`),
      scene: { type: "fraction-slice", shape: f.shape, mode: "show", parts: b, shaded: Array.from({ length: a }, (_, i) => i) },
      ids: shuffle(r, opts),
      correct: ans,
      feedback: Object.fromEntries(opts.slice(1).map((o) => [o, "area"])),
      sig: `ff${a}/${b}${c}/${d}`,
    };
  },
};

export const divideFractions = {
  hints: { fit: T("Count how many of the small pieces fit inside the big piece.", "Compte combien de petits morceaux entrent dans le grand morceau."), share: T("Sharing a piece among more friends makes each share smaller.", "Partager un morceau entre plus d'amis rend chaque part plus petite.") },
  labels: {},
  gen(r, lv, cfg) {
    const f = food(r);
    if (cfg.mode === "unit") {
      const d = int(r, 2, 5);
      const m = int(r, 2, scale(lv, 3, 6));
      if (r() < 0.5) {
        const c = `1/${d * m}`;
        const opts = options(c, [`${m}/${d}`, `1/${d + m}`, `${d}/${m}`, `1/${d}`], 4, (x, y) => x === y);
        if (!opts) return null;
        return { prompt: T(`1/${d} of ${f.the.en} is left. It is shared fairly between ${m} friends. What fraction of the whole does each get?`, `Il reste 1/${d} ${f.ofThe.fr}. Il est partagé équitablement entre ${m} amis. Quelle fraction du tout chacun reçoit-il ?`), scene: { type: "fraction-slice", shape: f.shape, mode: "show", parts: d, shaded: [0] }, ids: shuffle(r, opts), correct: c, feedback: Object.fromEntries(opts.slice(1).map((o) => [o, "share"])), sig: `u1/${d}/${m}` };
      }
      const w = int(r, 2, 4);
      const c = String(w * d);
      const opts = options(c, [String(w + d), String(d), String(w * d + 1), String(w * d - 1)], 4);
      if (!opts) return null;
      return { prompt: T(`How many 1/${d}-slices can you cut from ${w} whole ${f.pl.en}?`, `Combien de parts de 1/${d} peut-on couper dans ${w} ${f.pl.fr} entières ?`), scene: { type: "fraction-slice", shape: f.shape, mode: "show", parts: d, wholes: w }, ids: shuffle(r, opts), correct: c, feedback: Object.fromEntries(opts.slice(1).map((o) => [o, "fit"])), sig: `uw${w}/${d}` };
    }
    // fraction ÷ unit fraction: how many 1/e fit in k/e0 (e is a multiple of e0)
    const e0 = int(r, 2, 6);
    const m = int(r, 2, scale(lv, 3, 4));
    const k = int(r, 1, e0 - 1);
    const e = e0 * m;
    const answer = k * m;
    const opts = options(String(answer), [String(answer + 1), String(k + m), String(Math.max(1, answer - 1)), String(e)], 4);
    if (!opts) return null;
    return {
      prompt: T(`How many 1/${e}s fit into ${k}/${e0}?`, `Combien de 1/${e} tiennent dans ${k}/${e0} ?`),
      scene: { type: "fraction-wall", mode: "show", rows: [e0, e], groupA: Array.from({ length: k }, (_, i) => `${e0}:${i}`), groupB: Array.from({ length: answer }, (_, i) => `${e}:${i}`) },
      ids: shuffle(r, opts),
      correct: String(answer),
      feedback: Object.fromEntries(opts.slice(1).map((o) => [o, "fit"])),
      sig: `ff${k}/${e0}in${e}`,
    };
  },
};

export const findWhole = {
  hints: { whole: T("Find the value of one slice first, then multiply by the number of slices in the whole.", "Trouve d'abord la valeur d'une part, puis multiplie par le nombre de parts du tout.") },
  labels: {},
  gen(r, lv) {
    const it = pick(r, ITEMS);
    const d = int(r, 3, scale(lv, 5, 10));
    const n = int(r, 1, d - 1);
    const unit = int(r, 2, 6);
    const part = unit * n;
    const whole = unit * d;
    const opts = options(String(whole), [String(part * d), String(part + d), String(unit), String(whole + unit), String(part * n)], 4);
    if (!opts) return null;
    return {
      prompt: T(`The coloured part (${n}/${d}) is ${part} ${it.en}. How many ${it.en} are there in the whole?`, `La partie coloriée (${n}/${d}) vaut ${part} ${it.fr}. Combien y a-t-il de ${it.fr} en tout ?`),
      scene: { type: "fraction-slice", shape: "bar", mode: "show", parts: d, shaded: Array.from({ length: n }, (_, i) => i), emoji: it.emoji },
      ids: shuffle(r, opts),
      correct: String(whole),
      feedback: Object.fromEntries(opts.slice(1).map((o) => [o, "whole"])),
      sig: `fw${n}/${d}${unit}${it.en}`,
    };
  },
};

// ---------------------------------------------------------------- G6: signs, complex, rates, decimals
const signed = (n, d) => {
  const f = reduce(n, d);
  return f.n === 0 ? "0" : fstr(f);
};
export const signedFractions = {
  hints: { sign: T("Check the sign first: same signs add, different signs subtract; the bigger number decides the sign.", "Vérifie d'abord le signe : mêmes signes, on additionne ; signes différents, on soustrait ; le plus grand nombre décide du signe."), rule: T("Multiply or divide the numbers, then use the sign rule: same signs give +, different signs give −.", "Multiplie ou divise les nombres, puis applique la règle des signes : mêmes signes donnent +, signes différents donnent −.") },
  labels: {},
  gen(r, lv, cfg) {
    const dens = [2, 3, 4, 5, 6, 8];
    const d1 = pick(r, dens);
    const d2 = pick(r, dens);
    const n1 = int(r, 1, d1 - 1) * (r() < 0.5 ? -1 : 1);
    const n2 = int(r, 1, d2 - 1) * (r() < 0.5 ? -1 : 1);
    const L = lcm(d1, d2);
    let res;
    let op;
    if (cfg.mode === "add") {
      const sub = r() < 0.4;
      op = sub ? "−" : "+";
      res = reduce(n1 * (L / d1) + (sub ? -1 : 1) * n2 * (L / d2), L);
    } else {
      const div = r() < 0.4;
      op = div ? "÷" : "×";
      res = div ? reduce(n1 * d2, d1 * n2) : reduce(n1 * n2, d1 * d2);
    }
    if (res.n === 0) return null;
    const c = fstr(res);
    const wrongs = [`${-res.n}/${res.d}`, signed(n1 + n2, d1 + d2), cfg.mode === "add" ? signed(Math.abs(n1) + Math.abs(n2), L) : signed(n1 * d2, d1 * n2 * (op === "÷" ? -1 : 1)), signed(res.n + 1, res.d)];
    const opts = options(c, wrongs, 4, (x, y) => eq(parse(x.includes("/") ? x : `${x}/1`), parse(y.includes("/") ? y : `${y}/1`)));
    if (!opts) return null;
    const show = (n, d) => (n < 0 ? `(−${-n}/${d})` : `${n}/${d}`);
    return {
      prompt: T(`${show(n1, d1)} ${op} ${show(n2, d2)} = ?`, `${show(n1, d1)} ${op} ${show(n2, d2)} = ?`),
      ids: shuffle(r, opts),
      texts: undefined,
      correct: c,
      feedback: Object.fromEntries(opts.slice(1).map((o) => [o, cfg.mode === "add" ? "sign" : "rule"])),
      sig: `sg${n1}/${d1}${op}${n2}/${d2}`,
    };
  },
};

export const complexFraction = {
  hints: { flip: T("Dividing by a fraction is the same as multiplying by its flipped fraction.", "Diviser par une fraction revient à multiplier par la fraction renversée.") },
  labels: {},
  gen(r) {
    const a = int(r, 1, 5);
    const b = int(r, a + 1, 8);
    const c = int(r, 1, 5);
    const d = int(r, c + 1, 8);
    const res = reduce(a * d, b * c);
    const ans = fstr(res);
    const opts = options(ans, [fstr(reduce(a * c, b * d)), fstr(reduce(b * c, a * d)), fstr(reduce(a * d + 1, b * c)), fstr(reduce(a + c, b + d))], 4, (x, y) => eq(parse(x.includes("/") ? x : `${x}/1`), parse(y.includes("/") ? y : `${y}/1`)));
    if (!opts) return null;
    return {
      prompt: T(`Simplify the complex fraction (${a}/${b}) over (${c}/${d}).`, `Simplifie la fraction complexe (${a}/${b}) sur (${c}/${d}).`),
      ids: shuffle(r, opts),
      correct: ans,
      feedback: Object.fromEntries(opts.slice(1).map((o) => [o, "flip"])),
      sig: `cx${a}/${b}${c}/${d}`,
    };
  },
};

const RATES = [
  [T("A snail crawls", "Un escargot rampe"), T("metre", "mètre"), T("a minute", "une minute"), T("metres per minute", "mètres par minute")],
  [T("A tap fills", "Un robinet remplit"), T("litre", "litre"), T("a minute", "une minute"), T("litres per minute", "litres par minute")],
  [T("A cyclist rides", "Un cycliste roule"), T("km", "km"), T("an hour", "une heure"), T("km per hour", "km par heure")],
];
export const unitRate = {
  hints: { rate: T("A unit rate is the amount for ONE: divide the amount by the time.", "Un taux unitaire est la quantité pour UN : divise la quantité par le temps.") },
  labels: {},
  gen(r) {
    const story = pick(r, RATES);
    const a = int(r, 1, 3);
    const b = int(r, a + 1, 6);
    const c = int(r, 1, 3);
    const d = int(r, c + 1, 6);
    const res = reduce(a * d, b * c);
    const ans = fstr(res);
    const opts = options(ans, [fstr(reduce(b * c, a * d)), fstr(reduce(a * c, b * d)), fstr(reduce(a * d + 1, b * c)), fstr(reduce(a + c, b + d))], 4, (x, y) => eq(parse(x.includes("/") ? x : `${x}/1`), parse(y.includes("/") ? y : `${y}/1`)));
    if (!opts) return null;
    return {
      prompt: T(`${story[0].en} ${a}/${b} ${story[1].en} in ${c}/${d} of ${story[2].en}. How many ${story[3].en} is that?`, `${story[0].fr} ${a}/${b} ${story[1].fr} en ${c}/${d} d'${story[2].fr}. Combien de ${story[3].fr} cela fait-il ?`),
      ids: shuffle(r, opts),
      correct: ans,
      feedback: Object.fromEntries(opts.slice(1).map((o) => [o, "rate"])),
      sig: `ur${story[1].en}${a}/${b}${c}/${d}`,
    };
  },
};

const REPEAT = { "1/3": "0.333…", "2/3": "0.666…", "1/6": "0.1666…", "5/6": "0.8333…", "1/9": "0.111…", "2/9": "0.222…", "1/11": "0.0909…", "1/7": "0.142857…" };
const terminates = (d) => {
  let x = d;
  while (x % 2 === 0) x /= 2;
  while (x % 5 === 0) x /= 5;
  return x === 1;
};
export const recurring = {
  hints: { stop: T("A fraction stops (terminates) only if its bottom number has just 2s and 5s as factors.", "Une fraction se termine seulement si son dénominateur n'a que des 2 et des 5 comme facteurs."), dec: T("Divide the top by the bottom: the same digits keep coming back.", "Divise le haut par le bas : les mêmes chiffres reviennent sans cesse.") },
  labels: { stops: T("It stops", "Elle s'arrête"), repeats: T("It repeats", "Elle se répète") },
  gen(r) {
    if (r() < 0.4) {
      const key = pick(r, Object.keys(REPEAT));
      const c = REPEAT[key];
      const [n] = key.split("/");
      const trunc = c.replace("…", "").slice(0, 4);
      const opts = options(c, [trunc, `0.${n}`, c.replace("…", "").slice(0, 3), `0.0${n}…`], 4);
      if (!opts) return null;
      return { prompt: T(`Which decimal is ${key}?`, `Quel nombre décimal est ${key} ?`), ids: shuffle(r, opts), correct: c, feedback: Object.fromEntries(opts.slice(1).map((o) => [o, "dec"])), sig: `rd${key}` };
    }
    const d = pick(r, [2, 3, 4, 5, 6, 7, 8, 9, 11, 12, 15, 16, 20, 25]);
    const n = int(r, 1, d - 1);
    const red = reduce(n, d);
    const stops = terminates(red.d);
    return {
      prompt: T(`Does ${n}/${d} as a decimal stop or repeat?`, `${n}/${d} en écriture décimale s'arrête-t-il ou se répète-t-il ?`),
      ids: ["stops", "repeats"],
      labelKeys: ["stops", "repeats"],
      correct: stops ? "stops" : "repeats",
      feedback: { [stops ? "repeats" : "stops"]: "stop" },
      sig: `rt${n}/${d}`,
    };
  },
};

const FACES = [
  [1, 2, "0.5", "50%"], [1, 4, "0.25", "25%"], [3, 4, "0.75", "75%"], [1, 5, "0.2", "20%"], [2, 5, "0.4", "40%"],
  [3, 5, "0.6", "60%"], [1, 8, "0.125", "12.5%"], [3, 8, "0.375", "37.5%"], [1, 10, "0.1", "10%"], [7, 10, "0.7", "70%"],
  [1, 20, "0.05", "5%"], [9, 20, "0.45", "45%"], [4, 5, "0.8", "80%"], [5, 8, "0.625", "62.5%"],
];
export const fiveFaces = {
  hints: { odd: T("Three of these show the very same number. Convert each one to the same form to find the odd one out.", "Trois d'entre eux montrent exactement le même nombre. Convertis-les dans la même forme pour trouver l'intrus."), tf: T("Think of 1/3 + 1/3 + 1/3: it makes exactly 1, and 0.333… + 0.333… + 0.333… = 0.999….", "Pense à 1/3 + 1/3 + 1/3 : cela fait exactement 1, et 0,333… + 0,333… + 0,333… = 0,999….") },
  labels: { true: T("True", "Vrai"), false: T("False", "Faux") },
  gen(r) {
    if (r() < 0.3) {
      const facts = [
        [T("0.999… is exactly equal to 1.", "0,999… est exactement égal à 1."), true],
        [T("0.999… is a tiny bit less than 1.", "0,999… est un tout petit peu plus petit que 1."), false],
        [T("1/3 + 1/3 + 1/3 = 1, so 0.333… × 3 = 1.", "1/3 + 1/3 + 1/3 = 1, donc 0,333… × 3 = 1."), true],
        [T("0.5 and 0.50 and 1/2 are three different numbers.", "0,5 et 0,50 et 1/2 sont trois nombres différents."), false],
      ];
      const [text, ok] = pick(r, facts);
      return { prompt: T(`True or false: ${text.en}`, `Vrai ou faux : ${text.fr}`), ids: ["true", "false"], labelKeys: ["true", "false"], correct: ok ? "true" : "false", feedback: { [ok ? "false" : "true"]: "tf" }, sig: `tf${text.en}` };
    }
    const [n, d, dec, pc] = pick(r, FACES);
    const k = pick(r, [2, 3, 4]);
    const same = [`${n * k}/${d * k}`, dec, pc];
    const shiftDec = String((Number(dec) + 0.1).toFixed(Math.max(2, dec.length - 2)));
    const bad = pick(r, [`${n + 1}/${d}`, shiftDec, `${Number(pc.replace("%", "")) + 10}%`]);
    const ids = shuffle(r, [...same, bad]);
    return {
      prompt: T(`Three of these are the same number as ${n}/${d}. Which one is NOT?`, `Trois de ces écritures sont le même nombre que ${n}/${d}. Laquelle ne l'est PAS ?`),
      ids,
      correct: bad,
      feedback: Object.fromEntries(ids.filter((i) => i !== bad).map((i) => [i, "odd"])),
      sig: `ff${n}/${d}${k}${bad}`,
    };
  },
};

// ---------------------------------------------------------------- name tables
export const TEMPLATES = {
  judgeFair, halfOrNot, cut, shade, nameIt, readFraction, ofSet, rulerPlace, wallMatch, wallCompare, wallAddSub, wallUnlike,
  beyondOne, tenthHundredth, simplify, benchmark, decompose, mixedAdd, multWhole, fracOfFrac, divideFractions, findWhole,
  signedFractions, complexFraction, unitRate, recurring, fiveFaces,
};
