import { useEffect, useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { judgeRun, runFrames, squareName, RUN_SIZE, type Square } from "../../world-games/roborun.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import { speak } from "./ToyRoomGame.js";
import type { RoboRunGame as RunData } from "./types.js";

const CSS = `
.fg--w-run .rr-cards{display:flex;flex-wrap:wrap;gap:.5rem;justify-content:center;margin:0;padding:0;list-style:none}
.fg--w-run .rr-card{min-width:88px;padding:.4rem .7rem;border:4px solid var(--c1);border-radius:16px;background:#fff;color:var(--ink);font-weight:800;text-align:center}
.fg--w-run .rr-arrow{display:block;font-size:2rem;line-height:1.1}
.fg--w-run .rr-dots{display:block;letter-spacing:.2em}
.fg--w-run .rr-board{display:grid;grid-template-columns:repeat(5,minmax(48px,64px));gap:4px;padding:10px;border-radius:22px;background:#8fc77a;border:4px solid var(--c1)}
.fg--w-run .rr-sq{position:relative;aspect-ratio:1;min-height:48px;padding:0;border:2px solid #7a6a45;border-radius:12px;background:#f6e7bd;display:grid;place-items:center;font-size:1.9rem;line-height:1;cursor:pointer}
.fg--w-run .rr-sq:disabled{cursor:default;opacity:1}
.fg--w-run .rr-picked{background:#fff4c2;border-color:var(--ink);border-width:4px}
.fg--w-run .rr-trail{background:#f3cf7a}
.fg--w-run .rr-nose{position:absolute;inset:-6px;pointer-events:none;transition:transform .3s ease}
.fg--w-run .rr-nose::before{content:"";position:absolute;top:0;left:50%;margin-left:-11px;border:11px solid transparent;border-top:0;border-bottom:16px solid #d6336c}
.fg--w-run .rr-btn{min-width:64px;min-height:52px;padding:.3rem 1.1rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
@media (prefers-reduced-motion:reduce){.fg--w-run .rr-nose{transition:none}}
`;

const ARROW = { forward: "⬆", left: "↶", right: "↷" };

/** Robot's Honey Run: read the arrow cards, put the honey where the robot will stop, then watch it run. */
export function RoboRunGame({ scene, outcome, onAnswer }: SceneRendererProps<RunData>) {
  useGameStyles("w-run", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { start, heading, dots, cards, words, ui, ariaLabel } = scene;
  const [honey, setHoney] = useState<Square | null>(null);
  const [step, setStep] = useState(0);

  const frames = runFrames(start, heading, cards);
  const ran = outcome !== "pending";
  const shown = ran ? Math.min(step, frames.length - 1) : 0;
  const frame = frames[shown]!;
  // The nose turns the short way round, so its angle counts on past a full turn.
  const angle = frames.slice(1, shown + 1).reduce((a, f, i) => a + ((f.heading - frames[i]!.heading + 5) % 4 - 1) * 90, heading * 90);
  const trail = new Set(frames.slice(0, shown).map((f) => f.at.join(",")));
  const route = `${ariaLabel} ${cards.map((c) => c.text).join(". ")}.`;

  useEffect(() => speak(route, words.lang), [route, words.lang]);

  // Once the honey is sent the robot runs, one hop or turn at a time.
  useEffect(() => {
    if (!ran || step >= frames.length - 1) return undefined;
    const timer = setTimeout(() => setStep(step + 1), 550);
    return () => clearTimeout(timer);
  }, [ran, step, frames.length]);

  return (
    <GameShell skin={scene.skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-run">
      <ol className="rr-cards" aria-label={words.cards}>
        {cards.map((c, i) => (
          <li key={i} className="rr-card" data-kind={c.kind}>
            <span className="rr-arrow" aria-hidden="true">
              {ARROW[c.kind]}
            </span>
            {c.text}
            {dots && c.n > 0 ? (
              <span className="rr-dots" aria-hidden="true">
                {"●".repeat(c.n)}
              </span>
            ) : null}
          </li>
        ))}
      </ol>
      <button type="button" className="rr-btn" onClick={() => speak(route, words.lang)}>
        <span aria-hidden="true">🔊 </span>
        {words.hear}
      </button>
      <div className="rr-board" role="group" aria-label={words.board}>
        {Array.from({ length: RUN_SIZE * RUN_SIZE }, (_, i) => {
          const x = i % RUN_SIZE;
          const y = Math.floor(i / RUN_SIZE);
          const robot = frame.at[0] === x && frame.at[1] === y;
          const picked = honey !== null && honey[0] === x && honey[1] === y;
          const name = squareName(words.square, x, y);
          return (
            <button
              key={i}
              type="button"
              className={`rr-sq${picked ? " rr-picked" : ""}${ran && trail.has(`${x},${y}`) ? " rr-trail" : ""}`}
              disabled={locked || robot}
              aria-pressed={picked}
              aria-label={robot ? `${words.robot} ${words.looks[frame.heading]!}` : picked ? `${name}, ${words.honey}` : name}
              onClick={() => {
                setHoney([x, y]);
                announce(`${name}, ${words.honey}`);
              }}
            >
              {robot ? (
                <>
                  <span aria-hidden="true">🤖</span>
                  <span className="rr-nose" data-facing={frame.heading} style={{ transform: `rotate(${String(angle)}deg)` }} />
                </>
              ) : picked ? (
                <span aria-hidden="true">🍯</span>
              ) : null}
            </button>
          );
        })}
      </div>
      <button
        type="button"
        className="fg-go"
        disabled={locked || honey === null}
        onClick={() => {
          if (honey === null) return;
          announce(words.ran);
          send(judgeRun(start, heading, cards, honey));
        }}
      >
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
