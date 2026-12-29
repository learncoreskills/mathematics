import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { TideCrabsGame as TideData } from "./types.js";

const CSS = `
.fg--w-tide .tc-beach{width:min(94vw,420px);box-sizing:border-box;border-radius:22px;border:4px solid var(--c1);overflow:hidden}
.fg--w-tide .tc-sea,.fg--w-tide .tc-sand{display:grid;grid-template-columns:repeat(5,minmax(48px,60px));grid-auto-rows:54px;justify-content:center;align-content:center;gap:5px;padding:.6rem .3rem;min-height:128px}
.fg--w-tide .tc-sea{background:linear-gradient(#5db8e8,#a9e0f5)}
.fg--w-tide .tc-sand{background:#f7dfa5}
.fg--w-tide .tc-spot{display:flex;align-items:center;justify-content:center;width:100%;height:100%;padding:0;border:0;background:none;font-size:2.4rem;line-height:1}
.fg--w-tide button.tc-spot{cursor:pointer;border-radius:12px;background:rgba(255,255,255,.45)}
.fg--w-tide button.tc-spot:disabled{cursor:default}
.fg--w-tide .tc-swim{animation:tc-swim .8s ease-out both}
.fg--w-tide .tc-dug{grid-column:1/-1;grid-row:span 2;align-self:center;justify-self:center;font-size:3rem}
.fg--w-tide .tc-sign{grid-column:1/-1;grid-row:span 2;align-self:center;justify-self:center;display:flex;align-items:center;gap:.5rem;padding:.3rem 1.2rem;border:5px solid #6b4423;border-radius:16px;background:#c89058;color:#1d1208;font-size:2.8rem;font-weight:800}
.fg--w-tide .tc-wave{display:flex;align-items:center;gap:.5rem;min-height:56px;padding:.3rem 1.4rem;border:3px solid var(--c1);border-radius:999px;background:var(--c2);color:var(--ink);font-size:1.1rem;font-weight:800;cursor:pointer}
.fg--w-tide .tc-say{margin:0;font-weight:800;color:var(--ink);text-align:center}
.fg--w-tide .tc-numbers{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;width:min(94vw,420px)}
.fg--w-tide .tc-number{width:56px;height:56px;border:3px solid var(--c1);border-radius:50%;background:#fff6df;color:#1d1208;font-size:1.5rem;font-weight:800;cursor:pointer}
.fg--w-tide .tc-number:disabled,.fg--w-tide .tc-wave:disabled{opacity:.55;cursor:default}
@keyframes tc-swim{from{transform:translateY(90px)}to{transform:none}}
@media (prefers-reduced-motion:reduce){.fg--w-tide .tc-swim{animation:none}}
`;

/** Tide Takes Crabs: some crabs leave the sand with a wave; tap the number that are left. */
export function TideCrabsGame({ scene, outcome, onAnswer }: SceneRendererProps<TideData>) {
  useGameStyles("w-tide", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { mode, total, take, gone, max, words, skin, ui } = scene;
  /** "send": the crabs the child has put in the sea. */
  const [sent, setSent] = useState<number[]>([]);
  const [waved, setWaved] = useState(false);

  const acting = mode === "send";
  const away = acting ? sent : waved ? gone : [];
  const solved = outcome === "correct";
  const ready = acting ? sent.length > 0 : waved;
  // The crabs that stay dig in after the wave, so they cannot be counted until the answer is right.
  const dug = !acting && waved && !solved;
  const spots = Array.from({ length: total }, (_, i) => i);
  const named = (word: string, i: number): string => `${word} ${String(i + 1)}`;

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-tide">
      <div className="tc-beach">
        <div className="tc-sea" role="group" aria-label={words.sea}>
          {away.map((i) =>
            acting ? (
              <button
                key={i}
                type="button"
                className="tc-spot tc-swim"
                aria-label={named(words.back, i)}
                disabled={locked}
                onClick={() => setSent(sent.filter((s) => s !== i))}
              >
                <span aria-hidden="true">🦀</span>
              </button>
            ) : (
              <span key={i} className="tc-spot tc-swim" role="img" aria-label={named(words.swimmer, i)}>
                🦀
              </span>
            ),
          )}
        </div>
        <div className="tc-sand" role="group" aria-label={words.sand}>
          {mode === "hidden" && !solved ? (
            <span className="tc-sign" role="img" aria-label={`${words.dug}: ${String(total)}`}>
              <span aria-hidden="true">{total} 🦀</span>
            </span>
          ) : dug ? (
            <span className="tc-dug" role="img" aria-label={words.dug}>
              <span aria-hidden="true">🌊🌊🌊</span>
            </span>
          ) : (
            spots.map((i) =>
              away.includes(i) ? (
                <span key={i} className="tc-spot" />
              ) : acting ? (
                <button
                  key={i}
                  type="button"
                  className="tc-spot"
                  aria-label={named(words.send, i)}
                  disabled={locked}
                  onClick={() => setSent([...sent, i])}
                >
                  <span aria-hidden="true">🦀</span>
                </button>
              ) : (
                <span key={i} className="tc-spot" role="img" aria-label={named(words.crab, i)}>
                  🦀
                </span>
              ),
            )
          )}
        </div>
      </div>
      {acting ? null : (
        <button
          type="button"
          className="tc-wave"
          aria-label={waved ? words.again : words.wave}
          disabled={locked}
          onClick={() => {
            announce(waved ? words.again : words.dug);
            setWaved(!waved);
          }}
        >
          <span aria-hidden="true">🌊</span>
          {waved ? words.again : words.wave}
        </button>
      )}
      {solved ? (
        <p className="tc-say">{`${String(total)} ${words.take} ${String(take)} ${words.leaves} ${String(total - take)}`}</p>
      ) : null}
      <div className="tc-numbers" role="group" aria-label={words.answer}>
        {Array.from({ length: max + 1 }, (_, n) => (
          <button
            key={n}
            type="button"
            className="tc-number"
            aria-label={`${words.answer}: ${String(n)}`}
            disabled={locked || !ready}
            onClick={() => send(String(n))}
          >
            {n}
          </button>
        ))}
      </div>
      {region}
    </GameShell>
  );
}
