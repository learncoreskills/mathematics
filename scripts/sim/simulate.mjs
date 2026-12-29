/* eslint-disable no-undef */
// 093 T017: `npm run simulate -- --slice operon:G3 --archetype average --weeks 6 --seed 1 --json`
// Loads the real generators (TypeScript) through Vite's module runner, so no build step is needed.
// The pilot worlds (op, ns) have their own skill lists; every other catalogue topic plays its built activities.
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { createServer } from "vite";

import { questionActivityDirs } from "../activityDirs.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const SIM = process.env.LEARNER_SIM_SRC ?? resolve(ROOT, "../../app/packages/core/learner-sim/src/index.ts");

function parse(argv) {
  const out = { policy: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--json") out.json = true;
    else if (a.startsWith("--")) {
      const v = argv[++i];
      if (a === "--policy") out.policy.push(v);
      else out[a.slice(2)] = v;
    }
  }
  return out;
}

/** A slice of the real activities, loading only the ones it plays. */
async function catalogueSliceOf(server, id) {
  const [topic = "", level = ""] = id.split(":");
  const file = resolve(ROOT, "catalogue", `${level}.json`);
  const { skills } = /^(K|G\d)$/.test(level) && existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : { skills: [] };
  const adapter = await server.ssrLoadModule("/shared/headlessCatalogue.ts");
  const paths = questionActivityDirs();
  const loaded = new Map();
  for (const activity of adapter.sliceActivities(skills, topic)) {
    const path = paths.get(activity);
    if (path !== undefined) loaded.set(activity, (await server.ssrLoadModule(`/${path}/index.ts`)).default);
  }
  return adapter.catalogueSlice(topic, level, skills, loaded);
}

const args = parse(process.argv.slice(2));
if (args.slice === undefined) {
  console.error("usage: simulate --slice <world>:<grade> [--archetype average] [--weeks 6] [--seed 1] [--learners 200] [--policy a.json --policy b.json] [--json]");
  process.exit(2);
}

const server = await createServer({
  root: ROOT,
  configFile: false,
  logLevel: "silent",
  appType: "custom",
  server: { middlewareMode: true, fs: { strict: false } },
  resolve: { alias: { "@learncoreskills/learner-sim": SIM } },
});
try {
  const headless = await server.ssrLoadModule("/shared/world-games/headless.ts");
  const sim = await server.ssrLoadModule(SIM);
  const world = args.slice.split(":")[0];
  const pilot = world === "operon" || Object.hasOwn(headless.SLICE_WORLDS, world);
  const slice = pilot ? headless.headlessSlice(args.slice) : await catalogueSliceOf(server, args.slice);
  const options = {
    archetype: args.archetype ?? "average",
    seed: Number(args.seed ?? 1),
    learners: Number(args.learners ?? 200),
    weeks: Number(args.weeks ?? 6),
  };
  let result;
  if (args.policy.length === 2) {
    const [a, b] = args.policy.map((p) => ({ ...sim.DEFAULT_POLICY, ...JSON.parse(readFileSync(p, "utf8")) }));
    result = sim.simulateAb(slice, options, a, b);
  } else {
    result = sim.simulate(slice, options);
  }
  console.log(args.json ? JSON.stringify(result) : JSON.stringify(result, null, 2));
} finally {
  await server.close();
}
