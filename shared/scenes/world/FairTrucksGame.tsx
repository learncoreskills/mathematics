import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { FairTrucksGame as TrucksData } from "./types.js";

const CSS = `
.fg--w-fairtrucks .ft-depot{display:flex;flex-direction:column;align-items:center;gap:2px;width:100%;max-width:34rem;box-sizing:border-box;margin:0 auto;padding:8px;background:#fff;border:4px solid var(--c1);border-radius:16px;color:var(--ink);font-weight:900}
.fg--w-fairtrucks .ft-crates{display:grid;justify-content:center;gap:2px;font-size:clamp(1.1rem,5vw,1.6rem);line-height:1.15}
.fg--w-fairtrucks .ft-big{font-size:2rem}
.fg--w-fairtrucks .ft-pairs{display:flex;flex-direction:column;gap:.6rem;width:100%;max-width:34rem;margin:0 auto}
.fg--w-fairtrucks .ft-pair{display:grid;grid-template-columns:1fr 1fr;gap:.2rem .6rem;min-height:56px;padding:6px 8px 10px;border:5px solid var(--ink);border-radius:20px;background:#fff;color:var(--ink);cursor:pointer;box-shadow:0 4px 0 var(--c1)}
.fg--w-fairtrucks .ft-tag{grid-column:1/-1;justify-self:center;font-size:1rem;font-weight:900}
.fg--w-fairtrucks .ft-pair:hover:enabled,.fg--w-fairtrucks .ft-pair:focus-visible{background:var(--c2)}
.fg--w-fairtrucks .ft-truck{display:flex;align-items:center;justify-content:center;gap:.4rem;font-size:1.8rem;font-weight:900}
.fg--w-fairtrucks .ft-box{display:grid;place-items:center;justify-content:center;gap:1px;min-width:3rem;padding:4px;border:3px solid var(--ink);border-radius:8px;font-size:clamp(1rem,4.5vw,1.4rem);line-height:1.15}
.fg--w-fairtrucks .ft-ask{margin:0;text-align:center;color:var(--ink);font-weight:800}
.fg--w-fairtrucks .ft-numbers{display:grid;grid-template-columns:repeat(5,56px);gap:.5rem;justify-content:center}
.fg--w-fairtrucks .ft-num{min-width:52px;min-height:56px;border:3px solid var(--c1);border-radius:14px;background:#fff;color:var(--ink);font-size:1.4rem;font-weight:900;cursor:pointer}
`;

const crates = (count: number, width: number) => (
  <span className="ft-crates" style={{ gridTemplateColumns: `repeat(${Math.min(width, count)},auto)` }} aria-hidden="true">
    {Array.from({ length: count }, (_, i) => (
      <span key={i}>📦</span>
    ))}
  </span>
);

/** Fair Trucks: tap the pair of trucks that shares every crate equally, then say how many one truck holds. */
export function FairTrucksGame({ scene, outcome, onAnswer }: SceneRendererProps<TrucksData>) {
  useGameStyles("w-fairtrucks", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [picked, setPicked] = useState(false);
  const { total, pairs, widths, depotWidth, numerals, numbers, words, skin, ui } = scene;
  const half = total / 2;
  // The doors stay shut while the child says the half, and open again once the answer is judged.
  const shut = picked && outcome === "pending";

  const choose = (a: number, b: number): void => {
    if (a !== half || b !== half) send(`${a}:${b}:0`);
    else {
      setPicked(true);
      announce(words.ask);
    }
  };

  const truck = (load: number, width: number) => (
    <span className="ft-truck">
      <span className="ft-box">{shut ? "🔒" : numerals ? load : crates(load, width)}</span>
      <span aria-hidden="true">🚚</span>
    </span>
  );

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-fairtrucks">
      <div className="ft-depot" role="img" aria-label={`${words.depot}: ${total} ${words.crates}`}>
        <span aria-hidden="true">{words.depot}</span>
        {numerals ? <span className="ft-big">{`${total} 📦`}</span> : crates(total, depotWidth)}
      </div>
      {picked ? (
        <>
          <div className="ft-pairs">
            <div className="ft-pair" role="img" aria-label={shut ? words.closed : `${words.pair}: ${half}, ${half}`}>
              {truck(half, 5)}
              {truck(half, 5)}
            </div>
          </div>
          <p className="ft-ask">{words.ask}</p>
          <div className="ft-numbers" role="group" aria-label={words.numbers}>
            {Array.from({ length: numbers }, (_, i) => i + 1).map((n) => (
              <button key={n} type="button" className="ft-num" aria-label={`${words.count} ${n}`} disabled={locked} onClick={() => send(`${half}:${half}:${n}`)}>
                {n}
              </button>
            ))}
          </div>
          {outcome === "correct" ? <p className="ft-ask">{`${words.halfOf} ${total} ${words.is} ${half}.`}</p> : null}
        </>
      ) : (
        <>
          <p className="ft-ask">{words.tap}</p>
          <div className="ft-pairs">
            {pairs.map(([a, b], i) => (
              <button key={`${a}-${b}`} type="button" className="ft-pair" aria-label={`${words.pair} ${i + 1}: ${a}, ${b}`} disabled={locked} onClick={() => choose(a, b)}>
                <span className="ft-tag">{`${words.pair} ${i + 1}`}</span>
                {truck(a, widths[i]![0])}
                {truck(b, widths[i]![1])}
              </button>
            ))}
          </div>
        </>
      )}
      {region}
    </GameShell>
  );
}
