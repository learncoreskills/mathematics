/**
 * Last step of the build: loads what was built the way the site does and compares it with the whole subject. The core
 * must offer the same activities, stand on its own (the app's build reads it as one text), refuse to play before
 * `prepare`, and find every activity in its island's bundle.
 */
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import type { ExerciseDefinition, SubjectEntry, SubjectManifest, SubjectModule } from "@learncoreskills/subject-contract";

const DIST = resolve(dirname(fileURLToPath(import.meta.url)), "..", "dist");

const load = async (file: string): Promise<SubjectModule> => {
  const { default: entry } = (await import(pathToFileURL(file).href)) as { default: SubjectEntry };
  return entry();
};
const shown = ({ key, label, description, icon, pluginId, competency, weight, game }: ExerciseDefinition) =>
  JSON.stringify({ key, label, description, icon, pluginId, competency: competency.id, weight, game });

export async function checkBundles(dist = DIST): Promise<string[]> {
  const problems: string[] = [];
  const manifest = JSON.parse(readFileSync(join(dist, "manifest.json"), "utf8")) as SubjectManifest;
  if (manifest.coreUrl === undefined) return ["manifest.json has no coreUrl"];
  const local = (url: string) => join(dist, url.replace(`/subjects/${manifest.folder}/`, ""));
  const core = local(manifest.coreUrl);
  if (/(?:^|[;\n}])\s*(?:import|export)[^;()]*from\s*["']/.test(readFileSync(core, "utf8"))) problems.push("the core bundle imports another file");

  const [whole, light] = await Promise.all([load(local(manifest.entryUrl)), load(core)]);
  const wanted = whole.exercises.map(shown);
  const got = light.exercises.map(shown);
  if (wanted.length !== got.length) problems.push(`the core has ${got.length} activities, the whole subject ${wanted.length}`);
  wanted.forEach((text, i) => text !== got[i] && problems.length < 20 && problems.push(`differs: ${text}\n     in the core: ${got[i] ?? "missing"}`));

  const questions = light.exercises.filter((e) => e.game === undefined);
  const first = questions[0]!;
  try {
    first.createSession(1, 1);
    problems.push(`${first.key} plays before it is loaded`);
  } catch {
    // expected
  }
  await light.prepare?.(questions.map((e) => e.key));
  if (light.prepare?.(questions.map((e) => e.key)) !== undefined) problems.push("prepare loads an island twice");
  const same = new Map(whole.exercises.map((e) => [e.key, e]));
  for (const e of questions) {
    const grade = e.competency.targetGrade === "P" ? "P" : 1;
    try {
      const played = JSON.stringify(e.createSession(grade, 7));
      if (played !== JSON.stringify(same.get(e.key)!.createSession(grade, 7))) problems.push(`${e.key} asks other questions than in the whole subject`);
    } catch (error) {
      problems.push(`${e.key}: ${(error as Error).message}`);
    }
  }
  return problems;
}

/* v8 ignore start -- CLI entry point */
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const problems = await checkBundles();
  for (const p of problems.slice(0, 30)) console.error(`  ${p}`);
  console.log(problems.length === 0 ? "bundles: OK" : `bundles: FAIL (${problems.length})`);
  process.exitCode = problems.length === 0 ? 0 : 1;
}
/* v8 ignore stop */
