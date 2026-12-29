import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { PEN_PAPER, judgeCopy, onPaper, penDots, type Dot, type PenMove } from "../../world-games/pencopy.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { PenCopyGame as PenCopyData } from "./types.js";

const CSS = `
.fg--w-pencopy .pc-papers{display:flex;flex-wrap:wrap;justify-content:center;gap:.8rem;width:min(96vw,680px)}
.fg--w-pencopy .pc-paper{flex:1 1 250px;max-width:330px;margin:0;text-align:center;font-weight:800;color:var(--ink)}
.fg--w-pencopy .pc-paper svg{display:block;width:100%;background:#fff;border:4px solid var(--c1);border-radius:16px}
.fg--w-pencopy .pc-program{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:.25rem;min-height:44px;width:min(94vw,560px);margin:0;padding:.3rem;list-style:none;border:3px dashed var(--c1);border-radius:14px;background:#fff;color:var(--ink)}
.fg--w-pencopy .pc-card{display:grid;place-items:center;width:34px;height:34px;border-radius:8px;background:var(--c2);font-size:1.3rem}
.fg--w-pencopy .pc-pad{display:grid;grid-template-columns:repeat(3,56px);grid-template-rows:repeat(3,56px);gap:.4rem;justify-content:center}
.fg--w-pencopy .pc-arrow{border:3px solid var(--c1);border-radius:14px;background:#fff;color:var(--ink);font-size:1.7rem;cursor:pointer;box-shadow:0 4px 0 rgba(0,0,0,.2)}
.fg--w-pencopy .pc-arrow:disabled{opacity:.4;cursor:default}
.fg--w-pencopy .pc-robot{grid-area:2/2;display:grid;place-items:center;font-size:2rem}
.fg--w-pencopy .pc-actions{display:flex;flex-wrap:wrap;justify-content:center;gap:.8rem}
.fg--w-pencopy .pc-undo{min-height:48px;padding:.3rem 1.2rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
.fg--w-pencopy .pc-undo:disabled{opacity:.5;cursor:default}
`;

/** Where each arrow sits in the 3 by 3 pad (row / column) and how far the "➜" is turned. */
const PLACE: Record<PenMove, { area: string; turn: number }> = {
  UL: { area: "1/1", turn: -135 },
  U: { area: "1/2", turn: -90 },
  UR: { area: "1/3", turn: -45 },
  L: { area: "2/1", turn: 180 },
  R: { area: "2/3", turn: 0 },
  DL: { area: "3/1", turn: 135 },
  D: { area: "3/2", turn: 90 },
  DR: { area: "3/3", turn: 45 },
};

const Arrow = ({ move }: { move: PenMove }) => (
  <span aria-hidden="true" style={{ display: "inline-block", transform: `rotate(${PLACE[move].turn}deg)` }}>
    ➜
  </span>
);

const sx = (x: number): number => 6 + 10 * x;
const sy = (y: number): number => 6 + 10 * (PEN_PAPER.h - 1 - y);

function Paper({ start, moves, label, caption, pen }: { start: Dot; moves: readonly PenMove[]; label: string; caption: string; pen: boolean }) {
  const dots = penDots(start, moves);
  const end = dots[dots.length - 1] ?? start;
  return (
    <figure className="pc-paper">
      <figcaption>{caption}</figcaption>
      <svg viewBox={`0 0 ${10 * PEN_PAPER.w + 2} ${10 * PEN_PAPER.h + 2}`} role="img" aria-label={label}>
        {Array.from({ length: PEN_PAPER.w * PEN_PAPER.h }, (_, i) => (
          <circle key={i} cx={sx(i % PEN_PAPER.w)} cy={sy(Math.floor(i / PEN_PAPER.w))} r={1} fill="#7a8794" />
        ))}
        {moves.length > 0 ? (
          <polyline points={dots.map(([x, y]) => `${sx(x)},${sy(y)}`).join(" ")} fill="none" stroke="var(--ink)" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
        ) : null}
        <text x={sx(start[0])} y={sy(start[1])} fontSize={9} textAnchor="middle" dominantBaseline="central" fill="#e8890c">
          ★
        </text>
        {pen ? <circle cx={sx(end[0])} cy={sy(end[1])} r={3.2} fill="none" stroke="#d6336c" strokeWidth={1.4} /> : null}
      </svg>
    </figure>
  );
}

/** Cove Pen Robot: line up arrow cards so the robot draws a copy of the picture on the empty dot paper. */
export function PenCopyGame({ scene, outcome, onAnswer }: SceneRendererProps<PenCopyData>) {
  useGameStyles("w-pencopy", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [drawn, setDrawn] = useState<PenMove[]>([]);
  const { moves, modelStart, copyStart, arrows, names, words, skin, ui } = scene;
  const full = drawn.length >= moves.length + 6;

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-pencopy">
      <div className="pc-papers">
        <Paper start={modelStart} moves={moves} caption={words.model} label={`${words.model} ${words.picture}`} pen={false} />
        <Paper start={copyStart} moves={drawn} caption={words.copy} label={words.copy} pen />
      </div>
      <ol className="pc-program" aria-label={words.program}>
        {drawn.length === 0 ? <li>{words.empty}</li> : null}
        {drawn.map((m, i) => (
          <li key={i} className="pc-card" aria-label={names[m]}>
            <Arrow move={m} />
          </li>
        ))}
      </ol>
      <div className="pc-pad" role="group" aria-label={words.arrows}>
        <span className="pc-robot" aria-hidden="true">
          🤖
        </span>
        {arrows.map((m) => (
          <button
            key={m}
            type="button"
            className="pc-arrow"
            style={{ gridArea: PLACE[m].area }}
            aria-label={names[m]}
            disabled={locked || full || !penDots(copyStart, [...drawn, m]).every(onPaper)}
            onClick={() => {
              setDrawn([...drawn, m]);
              announce(names[m] ?? "");
            }}
          >
            <Arrow move={m} />
          </button>
        ))}
      </div>
      <div className="pc-actions">
        <button type="button" className="pc-undo" disabled={locked || drawn.length === 0} onClick={() => setDrawn(drawn.slice(0, -1))}>
          {ui["undo"]}
        </button>
        <button type="button" className="fg-go" disabled={locked || drawn.length === 0} onClick={() => send(judgeCopy(copyStart, moves, drawn))}>
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
