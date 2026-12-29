import { useState } from "react";
import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import { CLIP_MAX, judgeClips, type ClipThingKey } from "../../world-games/clipguess.js";
import type { ClipGuessGame as ClipData } from "./types.js";

/** Drawing units for one clip, and for the width of the quay (fixed, so it says nothing about the length). */
const UNIT = 40;
const WIDE = (CLIP_MAX + 1) * UNIT;
const START = UNIT / 2;

const CSS = `
.fg--w-clipguess .cg-view{box-sizing:border-box;max-width:94vw;padding:.6rem;border-radius:18px;border:4px solid var(--c1);background:#cfeaf7;align-self:center}
.fg--w-clipguess .cg-view svg{display:block;max-width:100%;height:auto}
.fg--w-clipguess .cg-row{display:flex;flex-wrap:wrap;gap:.5rem;justify-content:center;max-width:440px;align-self:center}
.fg--w-clipguess .cg-btn,.fg--w-clipguess .cg-tag{min-width:52px;min-height:52px;padding:0 .7rem;border:4px solid var(--c1);border-radius:14px;background:#fff;color:var(--ink);font-size:1.1rem;font-weight:900;cursor:pointer}
.fg--w-clipguess .cg-tag[aria-pressed="true"]{background:var(--ink);color:#fff}
.fg--w-clipguess .cg-btn:disabled,.fg--w-clipguess .cg-tag:disabled{opacity:.5;cursor:default}
.fg--w-clipguess .cg-q{margin:0;font-weight:900;color:var(--ink);text-align:center}
`;

/** Each thing drawn from its very left end (x = 0) to its very right end (x = 100). */
const ART: Record<ClipThingKey, { d: string; fill: string }> = {
  fish: { d: "M0 20Q22 0 56 9Q74 13 82 18L100 4V36L82 22Q74 27 56 31Q22 40 0 20Z", fill: "#00695c" },
  oar: { d: "M0 8H26V32H0zM26 16H94V24H26zM94 11H100V29H94z", fill: "#8d5524" },
  rope: { d: "M0 9H5V31H0zM5 15H95V25H5zM95 9H100V31H95z", fill: "#795548" },
  plank: { d: "M0 9H100V31H0z", fill: "#6d4c41" },
  ladder: { d: "M0 6H100V12H0zM0 28H100V34H0zM0 12H3V28H0zM24 12H27V28H24zM49 12H52V28H49zM73 12H76V28H73zM97 12H100V28H97z", fill: "#5d4037" },
};

function Thing({ thing, x, y, clips }: { thing: ClipThingKey; x: number; y: number; clips: number }) {
  return (
    <svg x={x} y={y} width={clips * UNIT} height={40} viewBox="0 0 100 40" preserveAspectRatio="none">
      <path d={ART[thing].d} fill={ART[thing].fill} />
    </svg>
  );
}

/** A paper clip that fills the whole width of its box, so touching boxes are touching clips. */
function Clip({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${String(x)} ${String(y)}) scale(${String(UNIT / 48)})`}>
      <rect x="1" y="1" width="46" height="46" rx="5" fill="#ffffff" stroke="#212121" strokeWidth="2" />
      <path d="M12 30H33A5 5 0 0 0 33 20H11A8.5 8.5 0 0 0 11 37H33A13 13 0 0 0 33 11H10" fill="none" stroke="#37474f" strokeWidth="3" strokeLinecap="round" />
    </g>
  );
}

/** Clip Guess: plant a flag on a guess, lay the clips, count them. Answer: the length, or the slip. */
export function ClipGuessGame({ scene, outcome, onAnswer }: SceneRendererProps<ClipData>) {
  useGameStyles("w-clipguess", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { thing, name, len, size, sample, known, knownThing, knownName, words, skin, ui } = scene;
  const [guess, setGuess] = useState<number | null>(null);
  const [planted, setPlanted] = useState(false);
  const [laid, setLaid] = useState(0);
  const [found, setFound] = useState<number | null>(null);
  const tall = sample === "under" ? 100 : 160;
  const numbers = Array.from({ length: CLIP_MAX }, (_, i) => i + 1);

  const pad = (label: string, value: number | null, choose: (n: number) => void) => (
    <div className="cg-row" role="group" aria-label={label}>
      {numbers.map((n) => (
        <button key={n} type="button" className="cg-tag" disabled={locked} aria-pressed={value === n} aria-label={`${label} ${String(n)}`} onClick={() => choose(n)}>
          {n}
        </button>
      ))}
    </div>
  );

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-clipguess">
      <p className="cg-q">{planted ? words.lay : words.guess}</p>
      <div className="cg-view">
        <svg role="img" aria-label={`${words.quay}: ${name}`} width={(WIDE / UNIT) * size} viewBox={`0 0 ${String(WIDE)} ${String(tall)}`}>
          <Thing thing={thing} x={START} y={4} clips={len} />
          {[START, START + len * UNIT].map((x) => (
            <line key={x} x1={x} x2={x} y1={0} y2={96} stroke="#455a64" strokeWidth="2" strokeDasharray="6 5" />
          ))}
          {!planted && sample === "under" && <Clip x={START} y={54} />}
          {Array.from({ length: laid }, (_, i) => (
            <Clip key={i} x={START + i * UNIT} y={54} />
          ))}
          {sample === "apart" && (
            <g>
              <Clip x={WIDE - 2 * UNIT} y={114} />
              <text x={WIDE - 2 * UNIT - 10} y={140} textAnchor="end" fontSize="20" fontWeight="bold" fill="#212121">
                {words.one}
              </text>
            </g>
          )}
          {sample === "none" && (
            <g>
              <Thing thing={knownThing} x={START + 3 * UNIT} y={108} clips={known} />
              <text x={START + 3 * UNIT} y={156} fontSize="18" fontWeight="bold" fill="#212121">
                {`${knownName} = ${String(known)} ${words.clips}`}
              </text>
            </g>
          )}
        </svg>
      </div>
      {!planted ? (
        <>
          {pad(words.flag, guess, setGuess)}
          <button
            type="button"
            className="cg-btn"
            disabled={locked || guess === null}
            onClick={() => {
              setPlanted(true);
              announce(words.lay);
            }}
          >
            🚩 {words.plant}
          </button>
        </>
      ) : (
        <>
          <p className="cg-q">
            🚩 {words.myflag} {guess}
          </p>
          <div className="cg-row">
            <button
              type="button"
              className="cg-btn"
              disabled={locked || laid >= CLIP_MAX}
              onClick={() => {
                setLaid((n) => Math.min(CLIP_MAX, n + 1));
                announce(words.layone);
              }}
            >
              {words.layone}
            </button>
            <button type="button" className="cg-btn" disabled={locked || laid === 0} onClick={() => setLaid((n) => Math.max(0, n - 1))}>
              {words.take}
            </button>
          </div>
          <p className="cg-q">{words.count}</p>
          {pad(words.tag, found, setFound)}
          <button
            type="button"
            className="fg-go"
            disabled={locked || found === null || laid === 0}
            onClick={() => {
              if (guess !== null && found !== null) send(judgeClips(guess, laid, found, len));
            }}
          >
            {ui["go"]}
          </button>
        </>
      )}
      {region}
    </GameShell>
  );
}
