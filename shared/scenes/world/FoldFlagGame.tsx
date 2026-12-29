import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { FoldFlagGame as FoldData } from "./types.js";

const CSS = `
.fg--w-foldflag .ff-flag{display:flex;align-items:stretch;justify-content:center;box-sizing:border-box;width:100%;max-width:34rem;margin:0 auto;padding:10px 6px;background:#fff;border:4px solid var(--c1);border-left:12px solid var(--ink);border-radius:6px 18px 18px 6px;min-height:150px}
.fg--w-foldflag .ff-col{display:flex;flex-direction:column;align-items:center;justify-content:center;flex:1 1 0;min-width:0;max-width:3.4rem;gap:2px;font-size:clamp(1.3rem,6vw,2rem);line-height:1.1;color:var(--ink)}
.fg--w-foldflag .ff-tint{background:var(--c2);border-radius:8px}
.fg--w-foldflag .ff-line{flex:0 0 8px;align-self:stretch;margin:0 1px}
.fg--w-foldflag .ff-here{background:var(--ink);border-radius:4px}
.fg--w-foldflag .ff-under{flex:1 1 0;align-self:stretch;display:grid;place-items:center;min-width:4rem;border:4px dashed var(--c1);border-radius:8px;font-size:2rem}
.fg--w-foldflag .ff-controls{display:flex;gap:.6rem;align-items:center;justify-content:center;width:100%;max-width:34rem;margin:0 auto}
.fg--w-foldflag .ff-controls input{flex:1;min-width:0;height:48px;accent-color:var(--c1);cursor:pointer}
.fg--w-foldflag .ff-step,.fg--w-foldflag .ff-num{min-width:52px;min-height:56px;border:3px solid var(--c1);border-radius:14px;background:#fff;color:var(--ink);font-size:1.4rem;font-weight:900;cursor:pointer}
.fg--w-foldflag .ff-ask{margin:0;text-align:center;color:var(--ink);font-weight:800}
.fg--w-foldflag .ff-numbers{display:grid;grid-template-columns:repeat(5,56px);gap:.5rem;justify-content:center}
.fg--w-foldflag .ff-row{display:flex;justify-content:center}
`;

/** Share the Stars: move the bar until half of the stars are on each side, then say how many one side holds. */
export function FoldFlagGame({ scene, outcome, onAnswer }: SceneRendererProps<FoldData>) {
  useGameStyles("w-foldflag", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [at, setAt] = useState(0);
  const [folded, setFolded] = useState(false);
  const { cols, numbers, tint, cover, words, skin, ui } = scene;
  const sum = (list: number[]): number => list.reduce((a, b) => a + b, 0);
  const left = sum(cols.slice(0, at));
  const total = sum(cols);
  // The stars show again once the answer is judged, so the child can check by looking.
  const hide = cover && folded && outcome === "pending";

  const move = (to: number): void => {
    const next = Math.max(0, Math.min(cols.length, to));
    setAt(next);
    announce(`${words.line} ${next}`);
  };

  const fold = (): void => {
    // Unequal sides are an answer of their own.
    if (2 * left !== total) send(`${left}:0`);
    else setFolded(true);
  };

  const column = (height: number, i: number) => (
    <span key={`c${i}`} className={`ff-col${tint && i < at ? " ff-tint" : ""}`} aria-hidden="true">
      {Array.from({ length: height }, (_, s) => (
        <span key={s}>★</span>
      ))}
    </span>
  );

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-foldflag">
      <div
        className="ff-flag"
        role="img"
        aria-label={hide ? `${words.flag}: ${words.hidden}` : `${words.flag}: ${cols.join(", ")}`}
      >
        {hide ? (
          <>
            <span className="ff-under">🔒</span>
            <span className="ff-line ff-here" />
            <span className="ff-under">🔒</span>
          </>
        ) : (
          cols.flatMap((height, i) => [
            column(height, i),
            i < cols.length - 1 ? <span key={`l${i}`} className={`ff-line${at === i + 1 ? " ff-here" : ""}`} aria-hidden="true" /> : null,
          ])
        )}
      </div>
      {folded ? (
        <>
          <p className="ff-ask">{words.ask}</p>
          <div className="ff-numbers" role="group" aria-label={words.numbers}>
            {Array.from({ length: numbers }, (_, i) => i + 1).map((n) => (
              <button key={n} type="button" className="ff-num" aria-label={`${words.count} ${n}`} disabled={locked} onClick={() => send(`${left}:${n}`)}>
                {n}
              </button>
            ))}
          </div>
          {outcome === "correct" ? <p className="ff-ask">{`${words.halfOf} ${total} ${words.is} ${total / 2}.`}</p> : null}
        </>
      ) : (
        <>
          <p className="ff-ask">{words.move}</p>
          <div className="ff-controls">
            <button type="button" className="ff-step" aria-label={words.left} disabled={locked || at === 0} onClick={() => move(at - 1)}>
              ◀
            </button>
            <input type="range" min={0} max={cols.length} value={at} aria-label={words.line} disabled={locked} onChange={(e) => move(Number(e.target.value))} />
            <button type="button" className="ff-step" aria-label={words.right} disabled={locked || at === cols.length} onClick={() => move(at + 1)}>
              ▶
            </button>
          </div>
          <div className="ff-row">
            <button type="button" className="fg-go" disabled={locked || at === 0 || at === cols.length} onClick={fold}>
              {words.fold}
            </button>
          </div>
        </>
      )}
      {region}
    </GameShell>
  );
}
