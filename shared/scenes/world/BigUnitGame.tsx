import { useState } from "react";
import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import { BIG_ROOM, judgeBig, type BigColour, type BigGuess, type BigUnit } from "../../world-games/bigunit.js";
import type { BigUnitGame as BigData } from "./types.js";

/** Drawing units for one cm, and for the width of the board (fixed, so it says nothing about the length). */
const CM = 40;
const WIDE = (BIG_ROOM + 1) * CM;
const START = CM / 2;
const FILL: Record<BigColour, string> = { blue: "#1565c0", orange: "#ef6c00" };
const height = (u: BigUnit) => (u.tall ? 64 : 34);

const CSS = `
.fg--w-bigunit .bu-view{box-sizing:border-box;width:100%;max-width:600px;padding:.5rem;border-radius:18px;border:4px solid var(--c1);background:#e3f2fd;align-self:center}
.fg--w-bigunit .bu-view svg{display:block;width:100%;height:auto}
.fg--w-bigunit .bu-row{display:flex;flex-wrap:wrap;gap:.5rem;justify-content:center;align-items:center;align-self:center}
.fg--w-bigunit .bu-btn{min-width:52px;min-height:52px;padding:0 .8rem;border:4px solid var(--c1);border-radius:14px;background:#fff;color:var(--ink);font-size:1.05rem;font-weight:900;cursor:pointer}
.fg--w-bigunit .bu-btn[aria-pressed="true"]{background:var(--ink);color:#fff}
.fg--w-bigunit .bu-btn:disabled{opacity:.5;cursor:default}
.fg--w-bigunit .bu-btn[aria-pressed="true"]:disabled{opacity:1}
.fg--w-bigunit .bu-q{margin:0;font-weight:900;color:var(--ink);text-align:center}
.fg--w-bigunit .bu-count{min-width:4.5rem;font-size:1.4rem;font-weight:900;color:var(--ink);text-align:center}
`;

function Block({ unit, x, y }: { unit: BigUnit; x: number; y: number }) {
  return <rect x={x + 1.5} y={y} width={unit.cm * CM - 3} height={height(unit)} rx="4" fill={FILL[unit.colour]} stroke="#212121" strokeWidth="3" />;
}

/** Big Block, Small Block: guess which block needs more, lay both rows, count. Answer: both counts, or the slip. */
export function BigUnitGame({ scene, outcome, onAnswer }: SceneRendererProps<BigData>) {
  useGameStyles("w-bigunit", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { len, sample, units, words, skin, ui } = scene;
  const [guess, setGuess] = useState<BigGuess | null>(null);
  // Once a block is down the rows give the answer away, so the guess stays as it is.
  const [started, setStarted] = useState(false);
  const [laid, setLaid] = useState<number[]>([0, 0]);
  const [found, setFound] = useState<number[]>([0, 0]);
  const word = (key: string) => words[key] ?? "";
  const set = (list: number[], i: number, value: number) => list.map((v, j) => (j === i ? value : v));
  const rowY = (i: number) => 52 + i * 78;
  const tall = sample === "under" ? 208 : 312;

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-bigunit">
      <p className="bu-q">{started ? word("lay") : word("guess")}</p>
      <div className="bu-view">
        <svg role="img" aria-label={word("ribbon")} viewBox={`0 0 ${String(WIDE)} ${String(tall)}`}>
          <path d={`M${String(START)} 8h${String(len * CM)}v28h${String(-len * CM)}z`} fill="#c2185b" />
          {[START, START + len * CM].map((x) => (
            <line key={x} x1={x} x2={x} y1={0} y2={200} stroke="#37474f" strokeWidth="3" strokeDasharray="7 5" />
          ))}
          {units.map((u, i) => (
            <g key={u.colour}>
              {sample === "under" && laid[i] === 0 && <Block unit={u} x={START} y={rowY(i)} />}
              {Array.from({ length: laid[i] ?? 0 }, (_, k) => (
                <Block key={k} unit={u} x={START + k * u.cm * CM} y={rowY(i)} />
              ))}
              {sample === "apart" && <Block unit={u} x={START + (2 + i * 6) * CM} y={216} />}
              {sample === "apart" && (
                <text x={START + (2 + i * 6) * CM} y={305} fontSize="20" fontWeight="bold" fill="#212121">
                  {word(`name_${u.colour}`)}
                </text>
              )}
            </g>
          ))}
        </svg>
      </div>
      <div className="bu-row" role="group" aria-label={word("guess")}>
        {[...units.map((u) => u.colour), "same" as const].map((g) => (
          <button key={g} type="button" className="bu-btn" disabled={locked || started} aria-pressed={guess === g} onClick={() => setGuess(g)}>
            {g === "same" ? word("same") : word(`name_${g}`)}
          </button>
        ))}
      </div>
      {units.map((u, i) => {
        const down = laid[i] ?? 0;
        const count = found[i] ?? 0;
        return (
          <div key={u.colour} className="bu-row" role="group" aria-label={word(`row_${u.colour}`)}>
            <button
              type="button"
              className="bu-btn"
              disabled={locked || guess === null || down >= Math.floor(BIG_ROOM / u.cm)}
              onClick={() => {
                setStarted(true);
                setLaid((list) => set(list, i, (list[i] ?? 0) + 1));
                announce(word(`add_${u.colour}`));
              }}
            >
              {word(`add_${u.colour}`)}
            </button>
            <button type="button" className="bu-btn" disabled={locked || down === 0} onClick={() => setLaid((list) => set(list, i, Math.max(0, (list[i] ?? 0) - 1)))}>
              {word(`take_${u.colour}`)}
            </button>
            <button
              type="button"
              className="bu-btn"
              aria-label={word(`less_${u.colour}`)}
              disabled={locked || count === 0}
              onClick={() => setFound((list) => set(list, i, Math.max(0, (list[i] ?? 0) - 1)))}
            >
              −
            </button>
            <span className="bu-count" aria-live="polite">
              {count === 0 ? "?" : count}
              {u.cm === 1 && started && count > 0 ? " cm" : ""}
            </span>
            <button
              type="button"
              className="bu-btn"
              aria-label={word(`more_${u.colour}`)}
              disabled={locked || down === 0 || count >= BIG_ROOM}
              onClick={() => setFound((list) => set(list, i, (list[i] ?? 0) + 1))}
            >
              +
            </button>
            {u.cm === 1 && started && <p className="bu-q">{word(`cm_${u.colour}`)}</p>}
          </div>
        );
      })}
      <button
        type="button"
        className="fg-go"
        disabled={locked || guess === null || laid.includes(0) || found.includes(0)}
        onClick={() => {
          if (guess !== null) send(judgeBig(guess, laid, found, len, units));
        }}
      >
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
