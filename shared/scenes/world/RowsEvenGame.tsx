import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { RowsEvenGame as RowsData } from "./types.js";

const CSS = `
.fg--w-rows .re-chart{display:grid;gap:.45rem;width:min(96vw,520px);padding:.6rem .4rem;margin:0;list-style:none;border-radius:18px;background:#fff;border:4px solid var(--c1)}
.fg--w-rows .re-row{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:.35rem;border-bottom:2px dashed color-mix(in srgb,var(--c1) 40%,white);padding-bottom:.35rem}
.fg--w-rows .re-head{width:3.4rem;display:grid;justify-items:center;font-size:1.5rem;line-height:1.1}
.fg--w-rows .re-head small{font-size:.62rem;font-weight:800;color:var(--ink)}
.fg--w-rows .re-pics{display:grid;grid-template-columns:repeat(9,min(6.6vw,32px));font-size:min(5.4vw,1.6rem);min-height:36px;align-items:center;justify-items:center}
.fg--w-rows .re-lift{width:52px;height:52px;border-radius:14px;border:3px solid var(--c1);background:#fff;font-size:1.5rem;cursor:pointer}
.fg--w-rows .re-lift:disabled{opacity:.4}
.fg--w-rows .re-key{font-weight:800;color:var(--ink);margin:0}
.fg--w-rows .re-basket{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:.25rem;width:min(92vw,420px);min-height:52px;padding:.3rem .6rem;border-radius:0 0 26px 26px;border:4px solid var(--c2);border-top-style:dashed;background:#fff;font-size:1.6rem}
.fg--w-rows .re-nums{display:flex;flex-wrap:wrap;justify-content:center;gap:.4rem;width:min(94vw,440px)}
.fg--w-rows .re-num{width:52px;height:52px;border-radius:50%;border:3px solid var(--c1);background:#fff;color:var(--ink);font-size:1.4rem;font-weight:800;cursor:pointer}
.fg--w-rows .re-num[aria-pressed="true"]{background:var(--c2)}
.fg--w-rows .re-actions{display:flex;gap:.8rem;flex-wrap:wrap;justify-content:center}
.fg--w-rows .re-undo{min-height:48px;padding:.3rem 1.2rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
`;

/** Even Rows: lift pictures off a row until two rows match, then say how many came off. */
export function RowsEvenGame({ scene, outcome, onAnswer }: SceneRendererProps<RowsData>) {
  useGameStyles("w-rows", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  /** Row indexes of the lifted pictures, in order, so each lift can be undone. */
  const [lifted, setLifted] = useState<number[]>([]);
  const [said, setSaid] = useState<number | null>(null);
  const { rows, mode, words, skin, ui } = scene;
  const liftsOf = (i: number): number => lifted.filter((r) => r === i).length;
  const ready = mode === "number" ? said !== null : lifted.length > 0;

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-rows">
      <ul className="re-chart" aria-label={words.chart}>
        {rows.map((row, i) => {
          const left = row.n - liftsOf(i);
          return (
            <li key={row.id} className="re-row">
              <span className="re-head" aria-hidden="true">
                {row.emoji}
                <small>{row.name}</small>
              </span>
              <span className="re-pics" role="img" aria-label={`${row.name}: ${left}`}>
                {Array.from({ length: left }, (_, k) => (
                  <span key={k}>{row.emoji}</span>
                ))}
              </span>
              <button
                type="button"
                className="re-lift"
                disabled={locked || left === 0}
                aria-label={`${words.lift} ${row.name}`}
                onClick={() => {
                  setLifted([...lifted, i]);
                  announce(`${words.basket}: ${row.name}`);
                }}
              >
                <span aria-hidden="true">✋</span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="re-key">{words.key}</p>
      <div className="re-basket" role="img" aria-label={`${words.basket}: ${lifted.map((r) => rows[r]!.emoji).join(" ")}`}>
        <span aria-hidden="true">🧺</span>
        {lifted.map((r, k) => (
          <span key={k} aria-hidden="true">
            {rows[r]!.emoji}
          </span>
        ))}
      </div>
      {mode === "number" ? (
        <div className="re-nums" role="group" aria-label={words.numbers}>
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
            <button key={n} type="button" className="re-num" disabled={locked} aria-pressed={said === n} onClick={() => setSaid(n)}>
              {n}
            </button>
          ))}
        </div>
      ) : null}
      <div className="re-actions">
        <button type="button" className="re-undo" disabled={locked || lifted.length === 0} onClick={() => setLifted(lifted.slice(0, -1))}>
          {ui["undo"]}
        </button>
        <button
          type="button"
          className="fg-go"
          disabled={locked || !ready}
          onClick={() => send(`L${rows.map((_, i) => liftsOf(i)).join("-")}_${mode === "number" ? said : "x"}`)}
        >
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
