/* global process, console */
// Reads the real activities (through Vite, no build) for the finishing pipeline.
//   node scripts/finish/probe.mjs --all <out.json>   fingerprint of every activity
//   node scripts/finish/probe.mjs --dossier <id>     what one activity teaches and shows, plus its closest look-alikes
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";

import { createServer } from "vite";

import { activityDir, activityIds, catalogueIndex, readText, similarity, ROOT } from "./lib.mjs";

const SEEDS = 8;
const SHAPE_SEEDS = 24;

async function withServer(fn) {
  const server = await createServer({ root: ROOT, configFile: false, logLevel: "silent", appType: "custom", server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true } });
  try {
    return await fn(async (id) => (await server.ssrLoadModule(`/${activityDir(id)}/index.ts`)).default);
  } finally {
    await server.close();
  }
}

/** `hash` changes when anything a child sees changes; `shapes` is the set of question kinds it asks. */
function fingerprint(activity) {
  const hash = createHash("sha1");
  const shapes = new Set();
  for (const tier of activity.manifest.tiers) {
    for (let seed = 1; seed <= SHAPE_SEEDS; seed++) {
      const q = activity.generateQuestion(tier, seed);
      const shown = activity.toPresentation(q, "en");
      const game = shown.presentation.scene?.game ?? shown.presentation.scene?.type ?? activity.manifest.format;
      shapes.add(`${game}:${q.promptKey ?? String(shown.presentation.prompt ?? q.id).replace(/\d+/g, "#")}`);
      if (seed <= SEEDS) hash.update(JSON.stringify([shown, activity.toPresentation(q, "fr")]));
    }
  }
  return { hash: hash.digest("hex"), shapes: [...shapes].sort() };
}

export async function fingerprintAll(load) {
  const out = {};
  for (const id of activityIds()) {
    try {
      out[id] = fingerprint(await load(id));
    } catch (error) {
      out[id] = { hash: `broken:${String(error).slice(0, 200)}`, shapes: [] };
    }
  }
  return out;
}

function sample(activity, tier, seed) {
  const q = activity.generateQuestion(tier, seed);
  const { presentation, correctAnswer } = activity.toPresentation(q, "en");
  const fr = activity.toPresentation(q, "fr").presentation;
  const { ui, skin, ...scene } = presentation.scene ?? {};
  delete scene.ariaLabel;
  return { tier, prompt: presentation.prompt, promptFr: fr.prompt, title: ui?.title, answer: correctAnswer, scene, place: skin?.place };
}

async function dossier(id, load) {
  const activity = await load(id);
  const entry = catalogueIndex().get(id);
  const me = fingerprint(activity);
  const all = await fingerprintAll(load);
  const alike = Object.entries(all)
    .filter(([other]) => other !== id)
    .map(([other, print]) => ({ id: other, grade: catalogueIndex().get(other)?.grade, same: similarity(me.shapes, print.shapes) }))
    .filter((o) => o.same > 0.3)
    .sort((a, b) => b.same - a.same)
    .slice(0, 8);
  const samples = activity.manifest.tiers.flatMap((tier) => [1, 2].map((seed) => sample(activity, tier, seed)));
  const ledger = JSON.parse(readText("scripts/finish/ledger.json"));
  const builtInWorld = Object.entries(ledger)
    .filter(([other, e]) => other !== id && e.status === "done" && entry && catalogueIndex().get(other)?.topic === entry.topic)
    .map(([other]) => ({ id: other, asks: all[other]?.shapes }))
    .slice(-12);
  return {
    id,
    version: activity.manifest.version,
    label: JSON.parse(readText(`${activityDir(id)}/strings.en.json`)).label,
    skills: entry?.skills ?? [],
    spec: readText(`${activityDir(id)}/index.ts`).match(/spec: (\{[\s\S]*?\}),\r?\n/)?.[1],
    questionKinds: me.shapes,
    lookAlikes: alike.slice(0, 6),
    alreadyBuiltInThisWorld: builtInWorld,
    samples,
  };
}

const [mode, arg] = process.argv.slice(2);
if (mode === "--all") await withServer(async (load) => writeFileSync(arg, JSON.stringify(await fingerprintAll(load))));
else if (mode === "--dossier") await withServer(async (load) => console.log(JSON.stringify(await dossier(arg, load))));
else {
  console.error("usage: probe.mjs --all <out.json> | --dossier <id>");
  process.exit(2);
}
