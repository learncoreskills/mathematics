import { useState, type CSSProperties } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { NibblesGame as NibblesData } from "./types.js";

const CSS = `
.fg--w-nibbles .nb-order{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:.4rem;margin:0;padding:.35rem 1rem;border:3px solid var(--c1);border-radius:999px;background:#fff6df;color:#1d1208;font-size:2rem;font-weight:800}
.fg--w-nibbles .nb-bite{width:2rem;height:2rem;border:3px dashed #6b4423;border-radius:50%}
.fg--w-nibbles .nb-plate,.fg--w-nibbles .nb-box{display:grid;grid-template-columns:repeat(5,minmax(48px,58px));grid-auto-rows:54px;justify-content:center;align-content:center;gap:5px;width:min(94vw,360px);box-sizing:border-box;padding:.6rem .3rem}
.fg--w-nibbles .nb-plate{min-height:128px;border:6px solid var(--c1);border-radius:40px;background:#fdfdfd}
.fg--w-nibbles .nb-box{border:4px solid #6b4423;border-radius:14px;background:#c89058}
.fg--w-nibbles .nb-spot{display:flex;align-items:center;justify-content:center;width:100%;height:100%;padding:0;border:0;background:none;font-size:2.3rem;line-height:1}
.fg--w-nibbles .nb-slot{border-radius:10px;background:rgba(255,246,223,.6)}
.fg--w-nibbles button.nb-slot{cursor:pointer}
.fg--w-nibbles .nb-eaten{animation:nb-eat .7s ease-in both;animation-delay:var(--wait)}
.fg--w-nibbles .nb-lid{grid-column:1/-1;grid-row:span 2;align-self:center;justify-self:center;display:flex;align-items:center;gap:.5rem;padding:.3rem 1.6rem;border-radius:60px 60px 10px 10px;background:#9aa7b5;color:#1d1208;font-size:2.6rem;font-weight:800}
.fg--w-nibbles .nb-add{display:flex;align-items:center;justify-content:center;gap:.3rem;min-width:110px;min-height:60px;border:3px solid var(--c1);border-radius:999px;background:var(--c2);color:var(--ink);font-size:1.8rem;font-weight:800;cursor:pointer}
.fg--w-nibbles .nb-row{display:flex;flex-wrap:wrap;justify-content:center;gap:12px}
.fg--w-nibbles button:disabled{cursor:default}
.fg--w-nibbles .nb-add:disabled,.fg--w-nibbles .fg-go:disabled{opacity:.55}
.fg--w-nibbles .nb-say{margin:0;font-weight:800;color:var(--ink);text-align:center}
@keyframes nb-eat{to{transform:translateY(-70px) scale(.3);opacity:0}}
@media (prefers-reduced-motion:reduce){.fg--w-nibbles .nb-eaten{animation:none;opacity:.15}}
`;

/** Guess the Nibbles: fill the box with as many snacks as will be left, then the monkey eats. */
export function NibblesGame({ scene, outcome, onAnswer }: SceneRendererProps<NibblesData>) {
  useGameStyles("w-nibbles", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { mode, total, take, gone, icon, box, words, skin, ui } = scene;
  const [guess, setGuess] = useState(0);
  // The monkey eats only once the guess is right, so a wrong guess cannot be read off the plate.
  const solved = outcome === "correct";
  const change = (n: number): void => {
    setGuess(n);
    announce(`${words.holds} ${String(n)}`);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-nibbles">
      <p className="nb-order" role="img" aria-label={`${words.monkey} ${String(take)}`}>
        <span aria-hidden="true">🐒 😋 {take}</span>
        {mode === "show" ? Array.from({ length: take }, (_, i) => <span key={i} className="nb-bite" aria-hidden="true" />) : null}
      </p>
      <div className="nb-plate" role="group" aria-label={words.plate}>
        {mode === "lid" && !solved ? (
          <span className="nb-lid" role="img" aria-label={`${words.lid} ${String(total)}`}>
            <span aria-hidden="true">
              {total} {icon}
            </span>
          </span>
        ) : (
          Array.from({ length: total }, (_, i) => {
            const eaten = solved && gone.includes(i);
            return (
              <span
                key={i}
                className={eaten ? "nb-spot nb-eaten" : "nb-spot"}
                style={eaten ? ({ "--wait": `${String(gone.indexOf(i) * 0.25)}s` } as CSSProperties) : undefined}
                role="img"
                aria-label={`${eaten ? words.ate : words.snack} ${String(i + 1)}`}
              >
                {icon}
              </span>
            );
          })
        )}
      </div>
      {solved ? <p className="nb-say">{`${String(total)} − ${String(take)} = ${String(total - take)}`}</p> : null}
      <div className="nb-box" role="group" aria-label={words.box}>
        {Array.from({ length: box }, (_, i) =>
          i < guess ? (
            <button
              key={i}
              type="button"
              className="nb-spot nb-slot"
              aria-label={`${words.remove} ${String(i + 1)}`}
              disabled={locked}
              onClick={() => change(guess - 1)}
            >
              <span aria-hidden="true">{icon}</span>
            </button>
          ) : (
            <span key={i} className="nb-spot nb-slot" />
          ),
        )}
      </div>
      <div className="nb-row">
        <button type="button" className="nb-add" aria-label={words.add} disabled={locked || guess >= box} onClick={() => change(guess + 1)}>
          <span aria-hidden="true">＋ {icon}</span>
        </button>
        <button type="button" className="fg-go" disabled={locked} onClick={() => send(String(guess))}>
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
