// Usage: npm run game:assemble -- islands/<island>/activities/<id>
import process from "node:process";
import console from "node:console";
import { basename, resolve } from "node:path";

import { assembleGame } from "./assemble.ts";

const dir = process.argv[2] ? resolve(process.argv[2]) : "";
if (!dir) {
  console.error("usage: npm run game:assemble -- islands/<island>/activities/<id>");
  process.exit(2);
}
try {
  const { world, variant } = assembleGame(dir);
  console.log(`assembled ${basename(dir)}: world ${world}, variant ${variant}`);
} catch (error) {
  console.error(`FAIL: ${(error as Error).message}`);
  process.exit(1);
}
