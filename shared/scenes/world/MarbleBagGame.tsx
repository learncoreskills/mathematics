import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { MarbleBagGame as MarbleBagData } from "./types.js";

const CSS = `
.fg--w-marblebag .mb-bank{position:relative;width:min(94vw,420px);height:170px;border-radius:24px;border:4px solid #3d86a8;background:linear-gradient(90deg,#cde8a8 0 62%,#8fd0ee 62% 100%);overflow:hidden}
.fg--w-marblebag .mb-bag{position:absolute;left:5%;bottom:10px;width:120px;height:122px;border-radius:30% 30% 46% 46%;border:4px solid #5b3a1e;background:#b9844e;color:#fff;font-size:2.6rem;cursor:pointer}
.fg--w-marblebag .mb-bag:disabled{cursor:default}
.fg--w-marblebag .mb-tag{position:absolute;left:5%;top:6px;padding:.1rem .6rem;border-radius:12px;background:#fff;color:#2b251d;font-size:1.15rem;font-weight:800}
.fg--w-marblebag .mb-marble{display:inline-block;width:30px;height:30px;border-radius:50%;background:radial-gradient(circle at 32% 30%,#fff 0 8%,#e0574a 30%,#8c1f1f)}
.fg--w-marblebag .mb-fly{position:absolute;top:66px;left:50%;animation:mb-out 1.1s ease-in forwards}
@keyframes mb-out{0%{left:22%;top:50px;opacity:1}50%{top:12px;opacity:1}100%{left:80%;top:120px;opacity:0}}
@media (prefers-reduced-motion:reduce){.fg--w-marblebag .mb-fly{animation:none}}
.fg--w-marblebag .mb-say{min-height:1.6rem;margin:0;font-size:1.15rem;font-weight:800;color:var(--ink);text-align:center}
.fg--w-marblebag .mb-row{display:flex;flex-wrap:wrap;justify-content:center;gap:.4rem;max-width:420px}
.fg--w-marblebag .mb-marks{min-height:2rem;font-size:1.6rem;gap:.8rem}
.fg--w-marblebag .mb-num{min-width:50px;min-height:50px;border-radius:14px;border:4px solid #6b6256;background:#fff;color:#2b251d;font-size:1.35rem;font-weight:800;cursor:pointer}
.fg--w-marblebag .mb-num[aria-pressed="true"]{background:#fff6b8;border-color:var(--c1)}
.fg--w-marblebag .mb-num:disabled{cursor:default}
.fg--w-marblebag .mb-again{min-height:50px;padding:0 1rem;border-radius:999px;border:4px solid var(--c1);background:#fff;color:var(--ink);font-size:1.05rem;font-weight:800;cursor:pointer}
.fg--w-marblebag .mb-again:disabled{opacity:.45;cursor:default}
.fg--w-marblebag .mb-five{display:grid;grid-template-columns:repeat(5,30px);gap:4px;justify-content:center}
`;

/** The Marble Bag: count back while marbles jump out of the bag one by one, then say how many are left inside. */
export function MarbleBagGame({ scene, outcome, onAnswer }: SceneRendererProps<MarbleBagData>) {
  useGameStyles("w-marblebag", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { start, out, max, words, skin, ui } = scene;
  const [moved, setMoved] = useState(0);
  const [chosen, setChosen] = useState<number | undefined>(undefined);
  const done = moved === out;
  const left = start - out;

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-marblebag">
      <div className="mb-bank">
        <span className="mb-tag">{`${words.tag} ${String(start)}`}</span>
        <button
          type="button"
          className="mb-bag"
          aria-label={words.bag}
          disabled={locked || done}
          onClick={() => {
            setMoved(moved + 1);
            announce(words.out);
          }}
        >
          <span aria-hidden="true">👝</span>
        </button>
        {moved > 0 && <span key={moved} className="mb-marble mb-fly" aria-hidden="true" />}
      </div>
      <p className="mb-say">{moved === 0 ? "" : `➡️ ${words.out}`}</p>
      <div className="mb-row mb-marks" role="img" aria-label={`${words.marks} ${String(moved)}`}>
        {Array.from({ length: moved }, (_, i) => (
          <span key={i} aria-hidden="true">
            💦
          </span>
        ))}
      </div>
      {done && (
        <>
          <p className="mb-say">{words.done}</p>
          <div className="mb-row" role="group" aria-label={words.numbers}>
            {Array.from({ length: max + 1 }, (_, n) => (
              <button
                key={n}
                type="button"
                className="mb-num"
                aria-label={`${words.number} ${String(n)}`}
                aria-pressed={chosen === n}
                disabled={locked}
                onClick={() => setChosen(n)}
              >
                {n}
              </button>
            ))}
          </div>
        </>
      )}
      <div className="mb-row">
        <button
          type="button"
          className="mb-again"
          disabled={locked || moved === 0}
          onClick={() => {
            setMoved(0);
            setChosen(undefined);
          }}
        >
          🔁 {words.again}
        </button>
        <button type="button" className="fg-go" disabled={locked || !done || chosen === undefined} onClick={() => send(String(chosen))}>
          {words.open}
        </button>
      </div>
      {outcome === "correct" &&
        (left === 0 ? (
          <p className="mb-say">{words.empty}</p>
        ) : (
          <div className="mb-five" role="img" aria-label={`${words.inside} ${String(left)}`}>
            {Array.from({ length: left }, (_, i) => (
              <span key={i} className="mb-marble" aria-hidden="true" />
            ))}
          </div>
        ))}
      {region}
    </GameShell>
  );
}
