import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { BubbleTrailGame as BubbleData } from "./types.js";

const CSS = `
.fg--w-bubble .bt-rows{display:grid;gap:.5rem;width:min(94vw,420px);margin:0;padding:.6rem;list-style:none;border-radius:20px;background:#fff;border:4px solid var(--c1)}
.fg--w-bubble .bt-row{display:flex;justify-content:center;align-items:center;gap:.6rem;color:var(--ink);font-weight:800}
.fg--w-bubble .bt-spot{display:grid;justify-items:center;align-content:center;width:76px;min-height:72px;border-radius:16px;border:3px dashed var(--c1);font-size:1.8rem}
.fg--w-bubble .bt-full{border-style:solid;background:color-mix(in srgb,var(--c1) 14%,white)}
.fg--w-bubble .bt-given{background:color-mix(in srgb,var(--c2) 40%,white)}
.fg--w-bubble .bt-next{border-color:var(--c2);border-width:5px;animation:bt-glow 1s ease-in-out infinite alternate}
.fg--w-bubble .bt-card{display:grid;justify-items:center;width:84px;font-size:1.3rem;line-height:1.2;text-align:center}
.fg--w-bubble .bt-card small{font-size:.75rem}
.fg--w-bubble .bt-dots{display:grid;grid-template-columns:repeat(5,7px);gap:2px;min-height:16px}
.fg--w-bubble .bt-dots i{width:7px;height:7px;border-radius:50%;background:var(--ink)}
.fg--w-bubble .bt-pond{display:flex;flex-wrap:wrap;justify-content:center;gap:.8rem;width:min(94vw,460px);padding:1rem .5rem;border-radius:40px;background:color-mix(in srgb,var(--c1) 22%,white)}
.fg--w-bubble .bt-bubble{width:72px;height:72px;border-radius:50%;border:4px solid var(--c1);background:radial-gradient(circle at 32% 28%,#fff 0 14%,color-mix(in srgb,var(--c1) 10%,white) 40%);color:var(--ink);font-size:1.7rem;font-weight:800;cursor:pointer;animation:bt-bob 2s ease-in-out infinite alternate}
.fg--w-bubble .bt-bubble:nth-child(even){animation-delay:-1s}
.fg--w-bubble .bt-bubble:active:not(:disabled){transform:scale(1.2)}
.fg--w-bubble .bt-bubble:disabled{opacity:.5}
.fg--w-bubble .bt-gone{width:72px;height:72px}
.fg--w-bubble .bt-actions{display:flex;gap:.8rem;flex-wrap:wrap;justify-content:center}
.fg--w-bubble .bt-undo{min-height:48px;padding:.3rem 1.2rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
@keyframes bt-bob{from{translate:0 -3px}to{translate:0 4px}}
@keyframes bt-glow{from{background:#fff}to{background:color-mix(in srgb,var(--c2) 30%,white)}}
@media (prefers-reduced-motion:reduce){.fg--w-bubble .bt-bubble,.fg--w-bubble .bt-next{animation:none}}
`;

function Dots({ n }: { n: number }) {
  return (
    <span className="bt-dots" aria-hidden="true">
      {Array.from({ length: n }, (_, i) => (
        <i key={i} />
      ))}
    </span>
  );
}

/** Pop-up bubbles: for every row, pop the bubble that is one more or one less than the row's number. */
export function BubbleTrailGame({ scene, outcome, onAnswer }: SceneRendererProps<BubbleData>) {
  useGameStyles("w-bubble", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  /** The popped numbers, one per row from the top; each number has one bubble. */
  const [popped, setPopped] = useState<number[]>([]);
  const { bubbles, rows, dots, words, skin, ui } = scene;
  const full = popped.length >= rows.length;

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-bubble">
      <ol className="bt-rows" aria-label={words.rows}>
        {rows.map(({ start, step }, i) => {
          const value = popped[i];
          const next = i === popped.length;
          const word = step > 0 ? words.more : words.less;
          return (
            <li key={i} className="bt-row">
              <span className="bt-spot bt-full bt-given">
                {start}
                {dots && <Dots n={start} />}
              </span>
              <span className="bt-card">
                <span aria-hidden="true">{step > 0 ? "+1 ➜" : "−1 ➜"}</span>
                <small>{word}</small>
              </span>
              <span className={`bt-spot${value === undefined ? (next ? " bt-next" : "") : " bt-full"}`} role="img" aria-label={value === undefined ? (next ? words.next : words.empty) : String(value)}>
                <span aria-hidden="true">{value ?? "?"}</span>
                {dots && value !== undefined && <Dots n={value} />}
              </span>
            </li>
          );
        })}
      </ol>
      <div className="bt-pond" role="group" aria-label={words.pond}>
        {bubbles.map((n) =>
          popped.includes(n) ? (
            <span key={n} className="bt-gone" aria-hidden="true" />
          ) : (
            <button
              key={n}
              type="button"
              className="bt-bubble"
              disabled={locked || full}
              aria-label={`${words.bubble} ${String(n)}`}
              onClick={() => {
                setPopped([...popped, n]);
                announce(String(n));
              }}
            >
              {n}
            </button>
          ),
        )}
      </div>
      <div className="bt-actions">
        <button type="button" className="bt-undo" disabled={locked || popped.length === 0} onClick={() => setPopped(popped.slice(0, -1))}>
          {ui["undo"]}
        </button>
        <button type="button" className="fg-go" disabled={locked || !full} onClick={() => send(popped.join(">"))}>
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
