import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { SceneView, type SceneOutcome } from "@learncoreskills/activity-ui";

import mysteryBox from "../../../islands/patterns-algebra/activities/mystery-box-sums/index.js";
import { checkOutcome } from "../../world-games/defineGame.js";
import { EN_AL_EQUAL, FR_AL_EQUAL } from "../../world-games/strings-al.js";
import { resetHintStreak } from "../fractopia/games/GameShell.js";
import "../../registerScenes.js";

// F-2026-12-18-0405: each opted-in equal game, rendered for real, shows nothing before an answer, then hint.1, hint.2,
// hint.3 for consecutive wrong tries, and wrong, correct, wrong starts again at hint.1 (the correct answer resets the streak).

const ACTIVITIES = [
  ["mystery-box-sums", mysteryBox],
] as const;

type Activity = typeof mysteryBox;
type Question = ReturnType<Activity["generateQuestion"]>;
type Scene = { scene: { ui: Record<string, string> } };

/** A tiny host: it judges the answer with the activity's own check, and `Next` mounts the question again (a new round). */
function Host({ question, shown }: { question: Question; shown: Scene }) {
  const [round, setRound] = useState(0);
  const [outcome, setOutcome] = useState<SceneOutcome>("pending");
  return (
    <>
      <SceneView
        key={round}
        scene={shown.scene as never}
        label="game"
        outcome={outcome}
        reducedMotion
        onAnswer={(a) => setOutcome(checkOutcome(question, a).correct ? "correct" : "wrong")}
      />
      <button
        type="button"
        onClick={() => {
          setOutcome("pending");
          setRound((r) => r + 1);
        }}
      >
        Next
      </button>
    </>
  );
}

const user = userEvent.setup({ delay: null });
const next = () => user.click(screen.getByRole("button", { name: "Next" }));

/** One question of the activity, an untagged wrong answer for it, and a tagged one. */
function setup(activity: Activity, lang: "en" | "fr" = "en") {
  let question: Question | undefined;
  for (let seed = 1; seed < 400 && question === undefined; seed++) {
    const q = activity.generateQuestion(1, seed);
    if (q["misconception"] !== undefined) question = q;
  }
  if (question === undefined) throw new Error("no tagged question found");
  const tags = question["misconception"] as Record<string, string>;
  const tagged = Object.keys(tags)[0]!;
  let untagged = Number(question.correctId) + 1;
  while (String(untagged) in tags) untagged += 1;
  const shown = activity.toPresentation!(question, lang).presentation as unknown as Scene;
  const status = () => screen.queryByRole("status", { name: shown.scene.ui["help"] })?.textContent ?? "";
  const give = async (answer: string) => {
    for (const digit of answer) await user.click(screen.getByRole("button", { name: digit }));
    await user.click(screen.getByRole("button", { name: shown.scene.ui["go"]! }));
  };
  return { question, shown, tagged, untagged: String(untagged), status, give };
}

beforeEach(() => resetHintStreak());
afterEach(cleanup);

describe.each(ACTIVITIES)("%s in the shared hint region", (_id, activity) => {
  it("says nothing before an answer", () => {
    const { question, shown, status } = setup(activity);
    render(<Host question={question} shown={shown} />);
    expect(status()).toBe("");
  });

  it("climbs the ladder on untagged wrong answers: hint.1, hint.2, hint.3, then stays", async () => {
    const { question, shown, untagged, status, give } = setup(activity);
    render(<Host question={question} shown={shown} />);
    for (const rung of [1, 2, 3, 3]) {
      await give(untagged);
      expect(status()).toContain(EN_AL_EQUAL[`hint.equal.${rung}`]);
      await next();
    }
  });

  it("restarts at hint.1 after a correct answer: wrong, correct, wrong", async () => {
    const { question, shown, untagged, status, give } = setup(activity);
    render(<Host question={question} shown={shown} />);
    await give(untagged);
    expect(status()).toContain(EN_AL_EQUAL["hint.equal.1"]);
    await next();
    await give(question.correctId);
    expect(status()).toBe("");
    await next();
    await give(untagged);
    expect(status()).toContain(EN_AL_EQUAL["hint.equal.1"]);
    expect(status()).not.toContain(EN_AL_EQUAL["hint.equal.2"]);
  });

  it("shows the reason for a named slip, and the next rung after it", async () => {
    const { question, shown, question: q, tagged, untagged, status, give } = setup(activity);
    const tag = (q["misconception"] as Record<string, string>)[tagged]!;
    render(<Host question={question} shown={shown} />);
    await give(tagged);
    expect(status()).toContain(EN_AL_EQUAL[`reason.${tag}`]);
    expect(status()).not.toContain(EN_AL_EQUAL["hint.equal.1"]);
    await next();
    await give(untagged); // the slip was the first wrong try, so this untagged one is the second rung
    expect(status()).toContain(EN_AL_EQUAL["hint.equal.2"]);
  });
});

// F-2026-12-18-0601 (closes F-2026-12-16-1003): an equal game through the shared shell, in French too. The exact
// walk is wrong, Next, correct, Next, wrong: the correct answer clears the streak, so the last try gets hint.1, not hint.2.
describe("mystery-box-sums, wrong then correct then wrong, in English and French", () => {
  it.each([
    ["en", EN_AL_EQUAL],
    ["fr", FR_AL_EQUAL],
  ] as const)("%s: shows hint.1 and not hint.2 on the last wrong try", async (lang, strings) => {
    const { question, shown, untagged, status, give } = setup(mysteryBox, lang);
    render(<Host question={question} shown={shown} />);
    await give(untagged);
    expect(status()).toContain(strings["hint.equal.1"]);
    await next();
    await give(question.correctId);
    await next();
    await give(untagged);
    expect(status()).toContain(strings["hint.equal.1"]);
    expect(status()).not.toContain(strings["hint.equal.2"]);
  });
});
