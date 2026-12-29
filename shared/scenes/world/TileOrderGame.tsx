import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { judgeOrder, type Tile } from "../../world-games/tileorder.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { TileOrderGame as OrderData } from "./types.js";

const CSS = `
.fg--w-order .to-slip{margin:0 auto;padding:.4rem 1rem;border:3px dashed var(--ink);border-radius:12px;background:#fff;color:var(--ink);font-weight:800;font-size:1.3rem;width:max-content;max-width:100%}
.fg--w-order .to-shapes{display:flex;flex-wrap:wrap;gap:.6rem;justify-content:center;align-items:stretch;margin:0;padding:0;list-style:none}
.fg--w-order .to-card{display:grid;justify-items:center;align-content:end;gap:.3rem;padding:.5rem;border:3px solid var(--c1);border-radius:16px;background:#fff;color:var(--ink);font-weight:800}
.fg--w-order .to-fig{display:grid;gap:2px}
.fg--w-order .to-tile{width:18px;height:18px;border-radius:4px;background:var(--c1);border:1px solid var(--ink)}
.fg--w-order .to-new{background:var(--c2);border:3px solid var(--ink)}
.fg--w-order .to-gap{font-size:2rem;min-width:56px;min-height:56px;display:grid;place-items:center}
.fg--w-order .to-box{display:grid;grid-template-columns:repeat(5,26px) 8px repeat(5,26px);grid-auto-rows:26px;gap:3px;justify-content:center;min-height:55px;margin:0 auto;padding:.5rem;border:4px solid var(--ink);border-radius:6px 6px 18px 18px;background:#fff;width:max-content;max-width:100%}
.fg--w-order .to-label{margin:0;font-weight:800;color:var(--ink);text-align:center}
.fg--w-order .to-row{display:flex;flex-wrap:wrap;gap:.6rem;justify-content:center;align-items:center;color:var(--ink);font-weight:800}
.fg--w-order .to-btn{min-width:56px;min-height:48px;padding:.3rem 1rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
.fg--w-order .to-btn[aria-pressed="true"]{background:var(--c2);border-color:var(--ink)}
.fg--w-order .to-btn:disabled{opacity:.5;cursor:default}
`;

const key = (t: Tile): string => `${t[0]},${t[1]}`;

/** Tile Shop Order: read the growing shapes, pack the tiles for a much later one, and say how the pattern grows. */
export function TileOrderGame({ scene, outcome, onAnswer }: SceneRendererProps<OrderData>) {
  useGameStyles("w-order", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [packed, setPacked] = useState(0);
  const [said, setSaid] = useState<number | null>(null);
  const { figures, mark, max, growths, add, target, step, third, fourth, gap, words, skin, ui } = scene;
  const all = figures.flatMap((f) => f.tiles);
  const width = Math.max(...all.map((t) => t[0])) + 1;
  const height = Math.max(...all.map((t) => t[1])) + 1;

  const change = (by: number): void => {
    const next = Math.max(0, Math.min(max, packed + by));
    setPacked(next);
    announce(`${words.box}: ${next}`);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-order">
      <ol className="to-shapes">
        {figures.map((f, i) => {
          const older = mark && i > 0 ? new Set(figures[i - 1]!.tiles.map(key)) : undefined;
          return (
            <li key={f.n} className="to-card">
              <div
                className="to-fig"
                role="img"
                aria-label={`${words.shape} ${f.n}: ${f.tiles.length} ${words.tiles}`}
                style={{ gridTemplateColumns: `repeat(${width},18px)`, gridTemplateRows: `repeat(${height},18px)` }}
              >
                {f.tiles.map((t) => (
                  <span
                    key={key(t)}
                    className={`to-tile${older !== undefined && !older.has(key(t)) ? " to-new" : ""}`}
                    style={{ gridColumn: t[0] + 1, gridRow: height - t[1] }}
                  />
                ))}
              </div>
              <span>{`${words.shape} ${f.n}`}</span>
            </li>
          );
        }).flatMap((card, i) =>
          gap && i === 0
            ? [
                card,
                <li key="gap" className="to-card">
                  <span className="to-gap" role="img" aria-label={words.hidden}>
                    ?
                  </span>
                  <span>{`${words.shape} 2`}</span>
                </li>,
              ]
            : [card],
        )}
      </ol>
      <p className="to-slip">{`📋 ${words.order} ${step}`}</p>
      <p className="to-label">{`${words.box}: ${packed}`}</p>
      {/* Rows of ten with a space after five, so the packed tiles are easy to count. */}
      <div className="to-box" aria-hidden="true">
        {Array.from({ length: packed }, (_, i) => (
          <span key={i} className="to-tile" style={{ width: 26, height: 26, gridColumn: (i % 10) + (i % 10 < 5 ? 1 : 2), gridRow: Math.floor(i / 10) + 1 }} />
        ))}
      </div>
      <div className="to-row">
        <button type="button" className="to-btn" disabled={locked || packed >= max} onClick={() => change(1)}>
          {words.one}
        </button>
        <button type="button" className="to-btn" disabled={locked || packed + 5 > max} onClick={() => change(5)}>
          {words.five}
        </button>
        <button type="button" className="to-btn" disabled={locked || packed === 0} onClick={() => change(-1)}>
          {words.back}
        </button>
      </div>
      <div className="to-row" role="group" aria-label={words.adds}>
        <span>{words.adds}</span>
        {growths.map((k) => (
          <button key={k} type="button" className="to-btn" aria-label={`${words.adds} ${k}`} aria-pressed={said === k} disabled={locked} onClick={() => setSaid(k)}>
            {k}
          </button>
        ))}
        <span>{words.tiles}</span>
      </div>
      <div className="to-row">
        <button
          type="button"
          className="fg-go"
          disabled={locked || packed === 0 || said === null}
          onClick={() => send(judgeOrder({ add, target, step, third, fourth, gap }, packed, said!))}
        >
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
