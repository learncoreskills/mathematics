import { describe, expect, it } from "vitest";

import { EN_AL, FR_AL } from "./strings-al.js";
import { EN_DT, FR_DT } from "./strings-dt.js";
import { EN_FL, FR_FL } from "./strings-fl.js";
import { EN_GE, FR_GE } from "./strings-ge.js";
import { EN_ME, FR_ME } from "./strings-me.js";
import { EN_NT, FR_NT } from "./strings-nt.js";
import { EN_OP, FR_OP } from "./strings-op.js";
import { EN_PB, FR_PB } from "./strings-pb.js";
import { EN_PS, FR_PS } from "./strings-ps.js";
import { EN_PV, FR_PV } from "./strings-pv.js";
import { EN_RP, FR_RP } from "./strings-rp.js";
import { EN_WF, FR_WF } from "./strings-wf.js";

// Every world's strings are merged into one table, so a key defined by two worlds silently overrides the first
// (a prompt template would then miss the variables its own generator sends). Keys must be unique across worlds.

const WORLDS: Record<string, [Record<string, string>, Record<string, string>]> = {
  nt: [EN_NT, FR_NT], op: [EN_OP, FR_OP], pv: [EN_PV, FR_PV], rp: [EN_RP, FR_RP], prb: [EN_PB, FR_PB], fl: [EN_FL, FR_FL],
  alg: [EN_AL, FR_AL], mea: [EN_ME, FR_ME], geo: [EN_GE, FR_GE], pos: [EN_WF, FR_WF], dat: [EN_DT, FR_DT], psr: [EN_PS, FR_PS],
};

describe("world strings", () => {
  it("never define the same key in two worlds", () => {
    const owner = new Map<string, string>();
    const clashes: string[] = [];
    for (const [world, [en]] of Object.entries(WORLDS)) {
      for (const key of Object.keys(en)) {
        const first = owner.get(key);
        if (first !== undefined) clashes.push(`${key} (${first} and ${world})`);
        else owner.set(key, world);
      }
    }
    expect(clashes).toEqual([]);
  });

  it("carry the same keys in English and French", () => {
    for (const [world, [en, fr]] of Object.entries(WORLDS)) expect(Object.keys(fr).sort(), world).toEqual(Object.keys(en).sort());
  });
});
