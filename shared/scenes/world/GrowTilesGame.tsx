import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { judgeGrow, type Tile } from "../../world-games/growtiles.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { GrowTilesGame as GrowData } from "./types.js";

const CSS = `
.fg--w-grow .gt-steps{display:flex;flex-wrap:wrap;gap:.6rem;justify-content:center;align-items:flex-end;margin:0;padding:0;list-style:none}
.fg--w-grow .gt-card{display:grid;justify-items:center;gap:.3rem;padding:.5rem;border:3px solid var(--c1);border-radius:16px;background:#fff;color:var(--ink);font-weight:800}
.fg--w-grow .gt-fig{display:grid;gap:2px}
.fg--w-grow .gt-tile{width:18px;height:18px;border-radius:4px;background:var(--c1);border:1px solid var(--ink)}
.fg--w-grow .gt-new{background:var(--c2);border:3px solid var(--ink)}
.fg--w-grow .gt-hidden{font-size:2rem;min-width:56px;min-height:56px;display:grid;place-items:center}
.fg--w-grow .gt-label{margin:0;font-weight:800;color:var(--ink);text-align:center}
.fg--w-grow .gt-board{display:grid;grid-template-columns:repeat(7,48px);grid-auto-rows:48px;gap:2px;justify-content:center;max-width:100%;overflow:auto}
.fg--w-grow .gt-cell{width:48px;height:48px;padding:0;border:2px dashed var(--c1);border-radius:8px;background:#fff;cursor:pointer}
.fg--w-grow .gt-cell[aria-pressed="true"]{border:3px solid var(--ink);background:var(--c1);box-shadow:inset 0 -5px 0 rgba(0,0,0,.2)}
.fg--w-grow .gt-cell:disabled{cursor:default}
.fg--w-grow .gt-row{display:flex;flex-wrap:wrap;gap:.6rem;justify-content:center;align-items:center;color:var(--ink);font-weight:800}
.fg--w-grow .gt-num,.fg--w-grow .gt-undo{min-width:56px;min-height:48px;padding:.3rem 1rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
.fg--w-grow .gt-num[aria-pressed="true"]{background:var(--c2);border-color:var(--ink)}
`;

const same = (a: Tile, b: Tile): boolean => a[0] === b[0] && a[1] === b[1];

/** One drawn step, in the frame shared by all the steps so the growth lines up. */
function Figure({ tiles, older, width, height, label }: { tiles: Tile[]; older: Tile[] | undefined; width: number; height: number; label: string }) {
  return (
    <div className="gt-fig" role="img" aria-label={label} style={{ gridTemplateColumns: `repeat(${width},18px)`, gridTemplateRows: `repeat(${height},18px)` }}>
      {tiles.map((t) => (
        <span
          key={`${t[0]}-${t[1]}`}
          className={`gt-tile${older !== undefined && !older.some((o) => same(o, t)) ? " gt-new" : ""}`}
          style={{ gridColumn: t[0] + 1, gridRow: height - t[1] }}
        />
      ))}
    </div>
  );
}

/** Growing Staircase: look at steps 1 to 3, build a later step tile by tile, then say what each step adds. */
export function GrowTilesGame({ scene, outcome, onAnswer }: SceneRendererProps<GrowData>) {
  useGameStyles("w-grow", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [built, setBuilt] = useState<Tile[]>([]);
  const [history, setHistory] = useState<Tile[][]>([]);
  const [said, setSaid] = useState<number | null>(null);
  const { figures, before, target, step, add, mark, board, words, skin, ui } = scene;
  const all = figures.flat();
  const width = Math.max(...all.map((t) => t[0])) + 1;
  const height = Math.max(...all.map((t) => t[1])) + 1;
  const place = (t: Tile): string => `${words.row} ${t[1] + 1}, ${words.col} ${t[0] + 1}`;
  const cells = Array.from({ length: board * board }, (_, i): Tile => [i % board, board - 1 - Math.floor(i / board)]);

  const toggle = (t: Tile): void => {
    const on = built.some((b) => same(b, t));
    setHistory([...history, built]);
    setBuilt(on ? built.filter((b) => !same(b, t)) : [...built, t]);
    announce(place(t));
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-grow">
      <ol className="gt-steps">
        {figures.map((tiles, i) => (
          <li key={i} className="gt-card">
            <Figure
              tiles={tiles}
              older={mark && i > 0 ? figures[i - 1] : undefined}
              width={width}
              height={height}
              label={`${words.step} ${i + 1}: ${tiles.map(place).join("; ")}`}
            />
            <span>{`${words.step} ${i + 1}`}</span>
          </li>
        ))}
        {step > 4 ? (
          <li className="gt-card">
            <span className="gt-hidden" role="img" aria-label={words.hidden}>
              ?
            </span>
            <span>{`${words.step} 4`}</span>
          </li>
        ) : null}
      </ol>
      <p className="gt-label">{`${words.build} ${step}`}</p>
      <div className="gt-board" role="group" aria-label={`${words.build} ${step}`}>
        {cells.map((t) => (
          <button
            key={`${t[0]}-${t[1]}`}
            type="button"
            className="gt-cell"
            aria-label={place(t)}
            aria-pressed={built.some((b) => same(b, t))}
            disabled={locked}
            onClick={() => toggle(t)}
          />
        ))}
      </div>
      <div className="gt-row" role="group" aria-label={words.adds}>
        <span>{words.adds}</span>
        {[1, 2, 3, 4].map((k) => (
          <button key={k} type="button" className="gt-num" aria-label={`${words.adds} ${k}`} aria-pressed={said === k} disabled={locked} onClick={() => setSaid(k)}>
            {k}
          </button>
        ))}
        <span>{words.tiles}</span>
      </div>
      <div className="gt-row">
        <button
          type="button"
          className="gt-undo"
          disabled={locked || history.length === 0}
          onClick={() => {
            setBuilt(history[history.length - 1]!);
            setHistory(history.slice(0, -1));
          }}
        >
          {ui["undo"]}
        </button>
        <button
          type="button"
          className="fg-go"
          disabled={locked || built.length === 0 || said === null}
          onClick={() => send(judgeGrow({ figures, before, target, step, add }, built, said!))}
        >
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
