import { describe, it } from "vitest";

import { playOnly } from "./worldsPlay.js";

// Plays the single activity named by LCS_PLAY (scripts/finish/gate.mjs); skipped otherwise.
const id = process.env["LCS_PLAY"];
if (id) await playOnly(id);
else describe.skip("play one activity", () => it("needs LCS_PLAY", () => {}));
