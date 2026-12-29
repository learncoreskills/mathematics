// Wires a new world generator into the shared engine (definition, skins, strings). Run once per world from subjects/mathematics:
//   node scripts/world-games/wire.mjs <config.json>
// Config: { id, roll, spec, file, strings, en, fr, name, styles, vehicles, lands: { K: [c1,c2,ink,c1b,c2b,inkb,deco,heroes,props], ... } }
/* global process, console */
import fs from "node:fs";

const cfg = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const dir = "shared/world-games";
const edit = (file, fn) => {
  const p = `${dir}/${file}`;
  fs.writeFileSync(p, fn(fs.readFileSync(p, "utf8")));
};
const must = (s, needle) => {
  if (!s.includes(needle)) throw new Error(`anchor not found: ${needle}`);
  return s;
};

edit(`${cfg.file}.ts`, (s) => {
  if (s.includes("worldGameDefiner")) return s;
  return `import { worldGameDefiner } from "./defineGame.js";\n${s.trimEnd()}\n\n/** One game of this world. */\nexport const defineWorldGame = worldGameDefiner(${cfg.roll});\n`;
});

edit("strings.ts", (s) => {
  if (s.includes(`./${cfg.strings}.js`)) return s;
  s = s.replace('import { EN_NT', `import { ${cfg.en}, ${cfg.fr} } from "./${cfg.strings}.js";\nimport { EN_NT`);
  s = s.replace(/(WORLD_STRINGS_EN = \{[^}]*)\}/, `$1, ...${cfg.en} }`).replace(/(WORLD_STRINGS_FR = \{[^}]*)\}/, `$1, ...${cfg.fr} }`);
  return s;
});

edit("skins.ts", (s) => {
  if (s.includes(`"${cfg.id}"`) && s.includes(cfg.name)) return s;
  s = s.replace(/export type WorldId = ([^;]+);/, (_, t) => `export type WorldId = ${t} | "${cfg.id}";`);
  const lands = Object.entries(cfg.lands)
    .map(([land, d]) => `    ${land}: { palettes: [p("${d[0]}", "${d[1]}", "${d[2]}"), p("${d[3]}", "${d[4]}", "${d[5]}")], deco: e("${d[6]}"), heroes: e("${d[7]}"), props: e("${d[8]}") },`)
    .join("\n");
  const look = `/** ${cfg.name}. */\nconst ${cfg.const}: WorldLook = {\n  styles: ${JSON.stringify(cfg.styles)},\n  vehicles: ${JSON.stringify(cfg.vehicles)},\n  lands: {\n${lands}\n  },\n};\n\n`;
  s = must(s, "const LOOKS: Record<WorldId, WorldLook> = {");
  s = s.replace("const LOOKS: Record<WorldId, WorldLook> = {", `${look}const LOOKS: Record<WorldId, WorldLook> = {`);
  s = s.replace(/(const LOOKS: Record<WorldId, WorldLook> = \{[^}]*) \};/, `$1, ${cfg.id}: ${cfg.const} };`);
  return s;
});
console.log(`wired ${cfg.id}`);
