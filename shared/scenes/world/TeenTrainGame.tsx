import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { TeenTrainGame as TrainData } from "./types.js";

const CSS = `
.fg--w-teentrain .tt-card{display:flex;align-items:center;justify-content:center;gap:.6rem;margin:0;font-size:1.7rem;font-weight:800;color:var(--ink)}
.fg--w-teentrain .tt-track{display:flex;flex-direction:column;gap:.6rem;width:min(96vw,380px);padding:.6rem;border-radius:20px;background:color-mix(in srgb,var(--c1) 14%,white);border-bottom:10px solid var(--ink)}
.fg--w-teentrain .tt-car{box-sizing:border-box;padding:8px;border-radius:14px 14px 22px 22px;border:4px solid var(--c1);background:#fff}
.fg--w-teentrain .tt-car--full{border-color:var(--c2);background:#fff7d6}
.fg--w-teentrain .tt-seats{display:grid;grid-template-columns:repeat(5,minmax(48px,1fr));gap:5px;margin:0;padding:0;list-style:none}
.fg--w-teentrain .tt-seat{box-sizing:border-box;height:52px;display:flex;align-items:center;justify-content:center;border-radius:10px;border:3px solid #6b4a2b;background:#fff;font-size:1.7rem}
.fg--w-teentrain .tt-seat--new{border-color:var(--c2);background:#fff3b0}
.fg--w-teentrain .tt-cells{display:grid;grid-template-columns:repeat(5,minmax(48px,1fr));gap:5px;margin:0;padding:0}
.fg--w-teentrain .tt-cell{box-sizing:border-box;min-height:52px;display:flex;align-items:center;justify-content:center;border-radius:10px;border:3px dashed #b9a98a}
.fg--w-teentrain .tt-heap{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:2px 10px;min-height:60px}
.fg--w-teentrain .tt-heap .tt-counter:nth-child(3n+1){transform:translateY(7px) rotate(-8deg)}
.fg--w-teentrain .tt-heap .tt-counter:nth-child(3n+2){transform:translateY(-6px) rotate(6deg)}
.fg--w-teentrain .tt-counter{width:48px;height:48px;padding:0;border:0;border-radius:50%;background:transparent;font-size:1.7rem;cursor:pointer;touch-action:manipulation}
.fg--w-teentrain .tt-counter:focus-visible,.fg--w-teentrain .tt-move:focus-visible,.fg--w-teentrain .tt-plate:focus-visible{outline:4px solid var(--c2);outline-offset:2px}
.fg--w-teentrain .tt-counter:disabled{cursor:default}
.fg--w-teentrain .tt-wagon{display:flex;align-items:center;justify-content:center;gap:.8rem;min-height:64px}
.fg--w-teentrain .tt-shut{display:grid;place-items:center;min-width:84px;height:60px;border-radius:12px;border:4px solid var(--ink);background:repeating-linear-gradient(45deg,var(--c2) 0 10px,#fff 10px 20px);font-size:2.2rem;font-weight:900;color:var(--ink)}
.fg--w-teentrain .tt-shut span{padding:0 .5rem;border-radius:8px;background:#fff}
.fg--w-teentrain .tt-move,.fg--w-teentrain .tt-plate,.fg--w-teentrain .tt-undo{min-width:66px;min-height:52px;border-radius:14px;border:4px solid var(--c1);background:#fff;color:var(--ink);font-size:1.2rem;font-weight:800;cursor:pointer}
.fg--w-teentrain .tt-plate{font-size:1.7rem;min-width:62px}
.fg--w-teentrain .tt-move:disabled,.fg--w-teentrain .tt-undo:disabled,.fg--w-teentrain .tt-plate:disabled{opacity:.5;cursor:default}
.fg--w-teentrain .tt-row{display:flex;flex-wrap:wrap;justify-content:center;gap:.7rem}
.fg--w-teentrain .tt-say{margin:0;font-weight:700;color:var(--ink);text-align:center}
`;

const SEATS = 10;

/** Teen Train: move cargo from the back carriage into the front one until it holds ten, then pick the number on the train. */
export function TeenTrainGame({ scene, outcome, onAnswer }: SceneRendererProps<TrainData>) {
  useGameStyles("w-teentrain", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { a, b, mode, icon, plates, words, skin, ui } = scene;
  const [moved, setMoved] = useState(0);
  const gap = SEATS - a;
  const full = moved >= gap;
  const left = b - moved;
  const solved = outcome === "correct";

  const move = (): void => {
    if (locked || full) return;
    const next = moved + 1;
    setMoved(next);
    announce(next >= gap ? words.full : `${words.front}: ${String(a + next)}`);
  };
  const back = (): void => {
    if (locked || moved === 0) return;
    setMoved(moved - 1);
    announce(`${words.front}: ${String(a + moved - 1)}`);
  };

  const counters = Array.from({ length: left }, (_, i) => (
    <button key={i} type="button" className="tt-counter" aria-label={`${words.counter} ${String(i + 1)}`} disabled={locked || full} onClick={move}>
      <span aria-hidden="true">{icon}</span>
    </button>
  ));

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-teentrain">
      <p className="tt-card" aria-hidden="true">
        🚂 {a} + {b}
      </p>
      <div className="tt-track">
        <div className={`tt-car${full ? " tt-car--full" : ""}`} role="group" aria-label={`${words.front}: ${String(a + moved)}`}>
          <ol className="tt-seats">
            {Array.from({ length: SEATS }, (_, i) => {
              const state = i < a ? "start" : i < a + moved ? "new" : "empty";
              return (
                <li
                  key={i}
                  className={`tt-seat${state === "new" ? " tt-seat--new" : ""}`}
                  aria-label={`${words.seat} ${String(i + 1)}: ${state === "empty" ? words.empty : words.taken}`}
                >
                  <span aria-hidden="true">{state === "empty" ? "" : icon}</span>
                </li>
              );
            })}
          </ol>
        </div>
        <div className="tt-car" role="group" aria-label={words.back}>
          {mode === "open" ? (
            <ol className="tt-cells" style={{ listStyle: "none" }}>
              {Array.from({ length: SEATS }, (_, i) => (
                <li key={i} className="tt-cell">
                  {i < left ? counters[i] : null}
                </li>
              ))}
            </ol>
          ) : mode === "pile" ? (
            <div className="tt-heap">{counters}</div>
          ) : (
            <div className="tt-wagon">
              <div className="tt-shut" role="img" aria-label={`${words.wagon} ${String(b)}`}>
                <span aria-hidden="true">{b}</span>
              </div>
              <button type="button" className="tt-move" disabled={locked || full} onClick={move}>
                {words.move}
              </button>
            </div>
          )}
        </div>
      </div>
      {solved ? (
        <p className="tt-say" role="status">
          {`${String(a)} + ${String(gap)} = 10, 10 + ${String(b - gap)} = ${String(a + b)}`}
        </p>
      ) : (
        <p className="tt-say">{full ? words.ask : words.how}</p>
      )}
      {full ? (
        <div className="tt-row" role="group" aria-label={words.train}>
          {plates.map((n) => (
            <button key={n} type="button" className="tt-plate" aria-label={`${words.plate} ${String(n)}`} disabled={locked} onClick={() => send(String(n))}>
              {n}
            </button>
          ))}
        </div>
      ) : null}
      <div className="tt-row">
        <button type="button" className="tt-undo" disabled={locked || moved === 0} onClick={back}>
          ↩️ {ui["undo"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
