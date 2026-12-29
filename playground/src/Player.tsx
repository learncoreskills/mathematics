import { useEffect, useMemo, useState } from "react";

import type { Activity } from "@learncoreskills/activity-kit";
import { Confetti, SceneView, isAnsweringScene, isTapGated, useReducedMotion } from "@learncoreskills/activity-ui";
import type { SceneOutcome } from "@learncoreskills/activity-ui";

import { playTone, speak } from "./sound.js";

export interface PlayerProps {
  activity: Activity;
  tier: number | "P";
  lang: "en" | "fr";
  seed: number;
  sound: boolean;
}

/** Plays a full `createSession` of one activity, rendered with the shared scenes. */
export function Player({ activity, tier, lang, seed, sound }: PlayerProps) {
  const session = useMemo(() => activity.createSession(tier, seed), [activity, tier, seed]);
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [outcome, setOutcome] = useState<SceneOutcome>("pending");
  const [typed, setTyped] = useState("");
  const [tapsDone, setTapsDone] = useState(false);
  const reducedMotion = useReducedMotion();

  const question = session.questions[index];

  // Read each new question aloud when sound is on (and again when it is switched on).
  useEffect(() => {
    if (!sound || !question) return;
    const { presentation } = activity.toPresentation!(question, lang);
    speak(presentation.kind === "choice" ? presentation.prompt : presentation.equation, lang);
  }, [index, sound]);

  if (!question) {
    return (
      <section>
        <h3>
          Done: {score} / {session.questions.length}
        </h3>
        <button
          onClick={() => {
            setIndex(0);
            setScore(0);
            setOutcome("pending");
          }}
        >
          Play again
        </button>
      </section>
    );
  }

  const shown = activity.toPresentation!(question, lang);
  const { presentation, correctAnswer } = shown;
  const scene = presentation.scene;
  const answering = scene !== undefined && isAnsweringScene(scene);
  const gated = scene !== undefined && isTapGated(scene) && !tapsDone && outcome === "pending";

  function answer(value: string | number) {
    if (outcome !== "pending") return;
    const correct = activity.validateAnswer(question!, value).correct;
    setOutcome(correct ? "correct" : "wrong");
    if (sound) playTone(correct ? "correct" : "wrong");
    if (correct) setScore((s) => s + 1);
  }

  function next() {
    setIndex((i) => i + 1);
    setOutcome("pending");
    setTyped("");
    setTapsDone(false);
  }

  const prompt = presentation.kind === "choice" ? presentation.prompt : presentation.equation;

  return (
    <section key={question.id} style={{ position: "relative" }}>
      <p>
        Question {index + 1} / {session.questions.length} - score {score}
      </p>
      <h3>{prompt}</h3>
      {scene && (
        <SceneView
          scene={scene}
          label={prompt}
          outcome={outcome}
          reducedMotion={reducedMotion}
          {...(answering && { onAnswer: (a: string) => answer(a) })}
          onReady={() => setTapsDone(true)}
          correctAnswer={correctAnswer}
        />
      )}
      {!gated && !answering && presentation.kind === "choice" && (
        <div role="group" aria-label="Answers">
          {presentation.options.map((o) => (
            <button key={o.id} disabled={outcome !== "pending"} onClick={() => answer(o.id)}>
              {o.icon ? `${o.icon} ` : ""}
              {o.label}
            </button>
          ))}
        </div>
      )}
      {!gated && presentation.kind === "equation" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            answer(Number(typed));
          }}
        >
          <input aria-label="Answer" inputMode="numeric" value={typed} onChange={(e) => setTyped(e.target.value)} />
          <button type="submit" disabled={outcome !== "pending" || typed === ""}>
            Check
          </button>
        </form>
      )}
      {outcome !== "pending" && (
        <p>
          {outcome === "correct" ? "Correct!" : `Not quite. Answer: ${String(correctAnswer)}`}{" "}
          <button onClick={next}>Next</button>
        </p>
      )}
      {!reducedMotion && <Confetti fireKey={outcome === "correct" ? question.id : null} />}
    </section>
  );
}
