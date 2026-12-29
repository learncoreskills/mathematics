import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { SceneView, type SceneOutcome } from "@learncoreskills/activity-ui";

import station from "../../../islands/operations/activities/exchange-station/index.js";
import { checkOutcome } from "../../world-games/defineGame.js";
import { EN_OP_COLUMN } from "../../world-games/strings-op.js";
import { resetHintStreak } from "../fractopia/games/GameShell.js";
import "../../registerScenes.js";

// F-2026-12-17-0104: a real Operon activity (column subtraction) through the shared status region: the reason for the
// trap answer, else hint.1, hint.2, hint.3 for consecutive wrong tries, and wrong, correct, wrong starts again at hint.1.

type Question = ReturnType<typeof station.generateQuestion>;
type Scene = { scene: { ui: Record<string, string> } };

function trapQuestion(): Question {
  for (let seed = 1; seed < 400; seed++) {
    const q = station.generateQuestion(1, seed);
    if (q["misconception"] !== undefined) return q;
  }
  throw new Error("no tagged question found");
}

const question = trapQuestion();
const tagged = Object.keys(question["misconception"] as Record<string, string>)[0]!;
let untagged = String(Number(question.correctId) + 1);
while (untagged === tagged) untagged = String(Number(untagged) + 1);
const shown = station.toPresentation!(question, "en").presentation as unknown as Scene;

/** A tiny host: it judges the answer with the activity's own check, and `Next` mounts the question again (a new round). */
function Host() {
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
const status = () => screen.queryByRole("status", { name: shown.scene.ui["help"] })?.textContent ?? "";
const next = () => user.click(screen.getByRole("button", { name: "Next" }));

async function give(answer: string) {
  for (const digit of answer) await user.click(screen.getByRole("button", { name: digit }));
  await user.click(screen.getByRole("button", { name: shown.scene.ui["go"]! }));
}

beforeEach(() => resetHintStreak());
afterEach(cleanup);

describe("Operon column subtraction in the shared hint region", () => {
  it("says nothing before an answer", () => {
    render(<Host />);
    expect(status()).toBe("");
  });

  it("climbs the ladder on untagged wrong answers: hint.1, hint.2, hint.3, then stays", async () => {
    render(<Host />);
    for (const rung of [1, 2, 3, 3]) {
      await give(untagged);
      expect(status()).toContain(EN_OP_COLUMN[`hint.colSub.${rung}`]);
      await next();
    }
  });

  it("restarts at hint.1 after a correct answer: wrong, correct, wrong", async () => {
    render(<Host />);
    await give(untagged);
    expect(status()).toContain(EN_OP_COLUMN["hint.colSub.1"]);
    await next();
    await give(question.correctId);
    expect(status()).toBe("");
    await next();
    await give(untagged);
    expect(status()).toContain(EN_OP_COLUMN["hint.colSub.1"]);
    expect(status()).not.toContain(EN_OP_COLUMN["hint.colSub.2"]);
  });

  it("shows the reason for the trap answer instead of the hint", async () => {
    render(<Host />);
    await give(tagged);
    expect(status()).toContain(EN_OP_COLUMN["reason.smaller-from-larger"]);
    expect(status()).not.toContain(EN_OP_COLUMN["hint.colSub.1"]);
    await next();
    await give(untagged); // the trap was the first wrong try, so this untagged one is the second rung
    expect(status()).toContain(EN_OP_COLUMN["hint.colSub.2"]);
  });
});
