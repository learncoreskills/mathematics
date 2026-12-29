import { describe, expect, it } from "vitest";

import countBack from "../../islands/number-sense/activities/count-back-bridge-the-hundred/index.js";
import odometer from "../../islands/number-sense/activities/hundreds-odometer-count/index.js";
import { checkOutcome } from "./defineGame.js";
import { reasonForAnswer } from "./feedback.js";
import { EN_NS_COUNT, FR_NS_COUNT } from "./strings-ns.js";

// F-2026-12-18-1106: counting on past a nine (39, 40) and back past a ten (40, 39) carries slips a child really makes:
// 39 then 30 or 49 (the ones or the tens left behind), 40 then 30 (counted back by a ten).

type Activity = typeof odometer;
type Q = { payload: { picture: { text: string } }; correctId: string; misconception?: Record<string, string> };
type Scene = { scene: { ui: Record<string, string> } };
const uiOf = (activity: Activity, q: Q, lang: "en" | "fr"): Record<string, string> =>
  (activity.toPresentation!(q as never, lang).presentation as unknown as Scene).scene.ui;

/** Every question of an activity over its tiers and 200 seeds, with the term before the blank and the answer. */
function rolled(activity: Activity, up: boolean): { q: Q; before: number; answer: number }[] {
  const out: { q: Q; before: number; answer: number }[] = [];
  for (const tier of activity.manifest.tiers as number[]) {
    for (let seed = 1; seed <= 200; seed++) {
      const q = activity.generateQuestion(tier, seed) as unknown as Q;
      const row = q.payload.picture.text.split(", ");
      const hole = row.indexOf("?");
      const before = Number(row[hole - 1]);
      const answer = Number(q.correctId);
      if (up ? before % 10 === 9 : before % 10 === 0 && before > 0) out.push({ q, before, answer });
    }
  }
  return out;
}

const slips = (q: Q): string[] => Object.values(q.misconception ?? {}).filter((tag) => tag.startsWith("rollover-"));

describe("counting on past a nine (hundreds-odometer-count)", () => {
  it("comes up often enough to practise", () => {
    expect(rolled(odometer, true).length).toBeGreaterThan(40);
  });

  it("tags the tens-kept (39 then 30) and ones-kept (39 then 49) slips, each a wrong answer", () => {
    for (const { q, answer } of rolled(odometer, true)) {
      expect(q.misconception?.[String(answer - 10)]).toBe("rollover-tens-kept");
      expect(q.misconception?.[String(answer + 9)]).toBe("rollover-ones-kept");
      expect(checkOutcome(q as never, String(answer - 10))).toEqual({ correct: false, misconception: "rollover-tens-kept" });
      expect(checkOutcome(q as never, String(answer + 9))).toEqual({ correct: false, misconception: "rollover-ones-kept" });
    }
  });

  it("tags nothing as a rollover slip when no nine is crossed", () => {
    for (let seed = 1; seed <= 200; seed++) {
      const q = odometer.generateQuestion(1, seed) as unknown as Q;
      const row = q.payload.picture.text.split(", ");
      if (Number(row[row.indexOf("?") - 1]) % 10 !== 9) expect(slips(q), `seed ${seed}`).toEqual([]);
    }
  });
});

describe("counting back past a ten (count-back-bridge-the-hundred)", () => {
  it("comes up often enough to practise", () => {
    expect(rolled(countBack, false).length).toBeGreaterThan(40);
  });

  it("tags the counted-back-by-ten slip (40 then 30), a wrong answer", () => {
    for (const { q, answer } of rolled(countBack, false)) {
      expect(q.misconception?.[String(answer - 9)]).toBe("rollover-by-ten");
      expect(checkOutcome(q as never, String(answer - 9))).toEqual({ correct: false, misconception: "rollover-by-ten" });
    }
  });
});

describe("the rollover reasons", () => {
  const TAGS = ["rollover-tens-kept", "rollover-ones-kept", "rollover-by-ten"];
  const words = (s: string): string[] => s.match(/[\p{L}\p{N}']+/gu) ?? [];

  it("exist in English and French, short and gentle, with no number in the English", () => {
    for (const tag of TAGS) {
      const en = EN_NS_COUNT[`reason.${tag}`]!;
      const fr = FR_NS_COUNT[`reason.${tag}`]!;
      expect(en, tag).toBeTruthy();
      expect(fr, tag).toBeTruthy();
      expect(words(en).length, tag).toBeLessThanOrEqual(10);
      expect(words(fr).length, tag).toBeLessThanOrEqual(Math.floor(words(en).length * 1.3));
      expect(fr.length, tag).toBeLessThanOrEqual(en.length * 1.3);
      expect(en, tag).not.toMatch(/\b(wrong|incorrect|mistake|try again|hurry|quick|fast|seconds?|time|lose|lost)\b/i);
      expect(en, tag).not.toMatch(/[{}=\d]/);
    }
  });

  it("show for the matching decoy, in both languages", () => {
    const cases: [Activity, boolean, string, (a: number) => number][] = [
      [odometer, true, "rollover-tens-kept", (a) => a - 10],
      [odometer, true, "rollover-ones-kept", (a) => a + 9],
      [countBack, false, "rollover-by-ten", (a) => a - 9],
    ];
    for (const [activity, up, tag, wrong] of cases) {
      const { q, answer } = rolled(activity, up)[0]!;
      for (const [lang, strings] of [["en", EN_NS_COUNT], ["fr", FR_NS_COUNT]] as const) {
        expect(reasonForAnswer(uiOf(activity, q, lang), String(wrong(answer))), `${tag} ${lang}`).toBe(strings[`reason.${tag}`]);
      }
    }
  });
});
