import { cpSync, existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { validateManifest } from "@learncoreskills/activity-kit";

import { assembleGame } from "../engine/assemble.ts";
import { activityDirs, islandFolders } from "./activityDirs.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const FORMATS = ["choice", "numeric", "scene", "game"] as const;
const USAGE = "usage: npm run new:activity -- <island> <kebab-case-id> [--format choice|numeric|scene|game] [--grade G2] [--competency math.x.y] [--world numeria]";
type Format = (typeof FORMATS)[number];

const HEAD = `import { defineActivity, randInt } from "@learncoreskills/activity-kit";
`;
const TAIL_IMPORTS = `
import manifest from "./activity.json";
import en from "./strings.en.json";
import fr from "./strings.fr.json";

type Definition = Parameters<typeof defineActivity>[0];
`;
const CHOICE = `${HEAD}${TAIL_IMPORTS}
export default defineActivity({
  manifest: manifest as Definition["manifest"],
  strings: { en, fr },
  generate(_tier, rng) {
    const a = randInt(rng, 0, 9);
    const b = randInt(rng, 0, 9 - a);
    const sum = a + b;
    const values = [sum, sum + 1, sum + 2, sum + 3];
    return { a, b, optionValues: values, optionIds: ["a", "b", "c", "d"], correctId: "a" };
  },
  present(question) {
    const values = question.optionValues as number[];
    const ids = ["a", "b", "c", "d"];
    return {
      prompt: \`\${String(question.a)} + \${String(question.b)}\`,
      options: question.optionIds!.map((id) => ({ id, label: String(values[ids.indexOf(id)]) })),
    };
  },
});
`;
const SCENE = `${HEAD.replace("{ defineActivity, randInt }", "{ defineActivity, randInt }")}import type { Scene } from "@learncoreskills/plugin-engine";
${TAIL_IMPORTS}
export default defineActivity({
  manifest: manifest as Definition["manifest"],
  strings: { en, fr },
  generate(_tier, rng) {
    const start = randInt(rng, 1, 20);
    const hop = randInt(rng, 1, 3);
    const run = Array.from({ length: hop }, (_, k) => start + k);
    const scene: Scene = {
      type: "count-path",
      emoji: "🪷",
      paths: [{ optionId: "tap", numbers: run }],
      tap: { tags: "numbers", highlightLast: true, target: hop - 1 },
    };
    const values = [start + hop, start + hop + 1, start + hop + 2, start + hop + 3];
    return { start, hop, optionValues: values, optionIds: ["a", "b", "c", "d"], correctId: "a", scene };
  },
  present(question) {
    const values = question.optionValues as number[];
    const ids = ["a", "b", "c", "d"];
    return {
      prompt: \`\${String(question.start)} + \${String(question.hop)}\`,
      options: question.optionIds!.map((id) => ({ id, label: String(values[ids.indexOf(id)]) })),
      scene: question.scene!,
    };
  },
});
`;

/** The value after `--name`. */
const option = (args: string[], name: string): string | undefined => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : undefined);

/**
 * Creates an activity of either kind: questions (`index.ts`) or a standalone game (`game.html`, format "game"). It
 * copies the starter into the island and fills in the manifest. Nothing else lists it but the catalogue. Returns an exit code.
 */
export function main(argv: string[] = process.argv.slice(2), root = ROOT): number {
  const args = argv.filter((a) => a !== "--");
  const format = (option(args, "format") ?? "numeric") as Format;
  const [island, id] = args.filter((a, i) => !a.startsWith("--") && !args[i - 1]?.startsWith("--"));
  if (island === undefined || !islandFolders(root).includes(island)) {
    console.error(`${USAGE}\nislands: ${islandFolders(root).join(", ")}`);
    return 1;
  }
  if (id === undefined || !/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(id)) {
    console.error(USAGE);
    return 1;
  }
  if (!FORMATS.includes(format)) {
    console.error(`unknown format "${String(format)}" (${FORMATS.join(", ")})`);
    return 1;
  }
  const isGame = format === "game";
  const src = join(root, "islands", "_template", "activities", isGame ? "_starter-game" : "_starter");
  const dir = `islands/${island}/activities/${id}`;
  const dest = join(root, dir);
  const taken = activityDirs(root).get(id);
  if (taken !== undefined || existsSync(dest)) {
    console.error(`${taken ?? dir} already exists`);
    return 1;
  }
  cpSync(src, dest, { recursive: true });
  const manifestFile = join(dest, "activity.json");
  const starter = JSON.parse(readFileSync(manifestFile, "utf-8")) as Record<string, unknown>;
  const grade = option(args, "grade");
  const competency = option(args, "competency");
  const world = option(args, "world");
  const { version, interfaceVersion, ...rest } = starter;
  // The order a reader looks for: what it is, for whom, then the details.
  const manifest = {
    id,
    version,
    interfaceVersion,
    format,
    ...(grade !== undefined && { grade }),
    ...Object.fromEntries(Object.entries(rest).filter(([key]) => key !== "id" && key !== "format")),
    ...(competency !== undefined && { competencyIds: [competency] }),
    ...(isGame && world !== undefined && { game: { ...(starter.game as object), world } }),
  };
  const problems = validateManifest(manifest);
  if (problems.length > 0) {
    rmSync(dest, { recursive: true, force: true });
    console.error(problems.join("\n"));
    return 1;
  }
  writeFileSync(manifestFile, `${JSON.stringify(manifest, null, 2)}\n`);
  if (isGame) {
    const page = join(dest, "game.html");
    if (competency !== undefined) writeFileSync(page, readFileSync(page, "utf-8").replace("math.replace-me", competency));
    try {
      assembleGame(dest);
    } catch (error) {
      rmSync(dest, { recursive: true, force: true });
      console.error((error as Error).message);
      return 1;
    }
    console.log(`created ${dir} (game). Next: write game.html, npm run game:assemble and game:validate -- ${dir}, npm run test:game -- ${id}; then list it in catalogue/.`);
    return 0;
  }
  if (format !== "numeric") writeFileSync(join(dest, "index.ts"), format === "choice" ? CHOICE : SCENE);
  for (const f of readdirSync(dest).filter((n) => n.endsWith(".test.ts"))) {
    const file = join(dest, f);
    writeFileSync(file, readFileSync(file, "utf-8").replaceAll(`describe("starter"`, `describe("${id}"`));
  }
  if (format !== "numeric") {
    const t = join(dest, "generate.test.ts");
    writeFileSync(
      t,
      `import { describe, expect, it } from "vitest";\n\nimport activity from "./index";\n\ndescribe("${id}", () => {\n  it("is deterministic for a seed", () => {\n    expect(activity.generateQuestion(1, 7)).toEqual(activity.generateQuestion(1, 7));\n  });\n\n  it("accepts the right answer", () => {\n    const q = activity.generateQuestion(1, 3);\n    expect(activity.validateAnswer(q, q.correctId!).correct).toBe(true);\n  });\n});\n`,
    );
  }
  console.log(`created ${dir} (${format}). Next: edit activity.json (competencyIds, grade), strings (label, description), index.ts; then list it in catalogue/.`);
  return 0;
}

/* v8 ignore next */
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exit(main());
