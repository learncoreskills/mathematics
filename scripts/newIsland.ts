/** `npm run new:island -- <folder> <id>`: copies `islands/_template/island.json` to a new island, placed last. */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { loadSea, main as writeSea } from "./checkIslands.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

export function main(argv: string[] = process.argv.slice(2), root = ROOT): number {
  const [slug, id] = argv.filter((a) => a !== "--");
  if (slug === undefined || !/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(slug) || id === undefined || !/^[a-z][a-z0-9]*$/.test(id)) {
    console.error("usage: npm run new:island -- <kebab-case-folder> <short-id>");
    return 1;
  }
  const { islands } = loadSea(root).sea;
  if (existsSync(join(root, "islands", slug)) || islands.some((i) => i.id === id)) {
    console.error(`island ${slug} (${id}) already exists`);
    return 1;
  }
  const manifest = { ...(JSON.parse(readFileSync(join(root, "islands/_template/island.json"), "utf8")) as object), id, order: islands.length + 1 };
  mkdirSync(join(root, "islands", slug, "activities"), { recursive: true });
  writeFileSync(join(root, "islands", slug, "island.json"), `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(`created islands/${slug}: set its names, emblem and colour in island.json, then npm run sea`);
  return writeSea(["--write"], root);
}

/* v8 ignore start -- CLI entry */
if (process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main();
/* v8 ignore stop */
