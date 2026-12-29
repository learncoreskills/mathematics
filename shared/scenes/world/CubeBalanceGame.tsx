import { useState } from "react";
import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import { CUBE_PAN_MAX, CUBE_SAY_MAX } from "../../world-games/cubebalance.js";
import type { CubeBalanceGame as CubeData } from "./types.js";

const CSS = `
.fg--w-cubebalance .cb-view{box-sizing:border-box;width:100%;max-width:440px;padding:.5rem;border-radius:18px;border:4px solid var(--c1);background:#e3f2fd;align-self:center}
.fg--w-cubebalance .cb-view svg{display:block;width:100%;height:auto}
.fg--w-cubebalance .cb-line{display:flex;flex-wrap:wrap;gap:.4rem;justify-content:center;align-items:center;align-self:center;max-width:440px}
.fg--w-cubebalance .cb-btn{box-sizing:border-box;min-width:52px;min-height:52px;padding:0 .8rem;border-radius:12px;border:4px solid var(--c1);background:#fff;color:var(--ink);font-size:1.15rem;font-weight:900;cursor:pointer}
.fg--w-cubebalance .cb-btn[aria-pressed="true"]{background:#fff3c4;border-color:#6d4c41;box-shadow:0 0 0 4px #6d4c41}
.fg--w-cubebalance .cb-btn:disabled{opacity:.45;cursor:default}
.fg--w-cubebalance .cb-ask{font-weight:900;color:var(--ink)}
`;

const FONT = { small: 30, mid: 44, big: 56 } as const;
const DRAG = "cube";

function Cube({ x, y }: { x: number; y: number }) {
  return <rect className="cb-cube" x={x} y={y} width="18" height="18" rx="3" fill="#ffb300" stroke="#4e342e" strokeWidth="2.5" />;
}

/** Cube Scales: load identical cubes until the balance is level, then say the object's mass. Answer: `p4s4`. */
export function CubeBalanceGame({ scene, outcome, onAnswer }: SceneRendererProps<CubeData>) {
  useGameStyles("w-cubebalance", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { thing, weight, beside, words, skin, ui } = scene;
  const [pan, setPan] = useState(scene.start);
  const [said, setSaid] = useState<number | null>(null);
  const word = (key: string) => words[key] ?? "";

  // The object's side is the left one; positive means it is the heavier side.
  const lean = Math.sign(weight + beside - pan);
  const drop = lean * 30;
  const left = { x: 90, y: 66 + drop };
  const right = { x: 310, y: 66 - drop };
  const state = (n: number) => {
    const d = Math.sign(weight + beside - n);
    return d === 0 ? word("same") : d > 0 ? word("up") : word("down");
  };
  const alt = `${word("scale")} ${thing.name}. ${beside > 0 ? `${word("beside")}: ${String(beside)}. ` : ""}${word("onpan")}: ${String(pan)}. ${state(pan)}.`;

  const load = (n: number) => {
    if (locked || n < 0 || n > CUBE_PAN_MAX) return;
    setPan(n);
    announce(`${word("onpan")}: ${String(n)}. ${state(n)}.`);
  };

  const hanger = ({ x, y }: { x: number; y: number }) => (
    <>
      <path d={`M${String(x)} ${String(y)}l-52 70M${String(x)} ${String(y)}l52 70`} stroke="#546e7a" strokeWidth="2" fill="none" />
      <path d={`M${String(x - 60)} ${String(y + 70)}h120q-10 20-60 20t-60-20z`} fill="#b0bec5" stroke="#37474f" strokeWidth="3" />
    </>
  );

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-cubebalance">
      <div
        className="cb-view"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          if (e.dataTransfer.getData("text/plain") === DRAG) load(pan + 1);
        }}
      >
        <svg role="img" aria-label={alt} viewBox="0 0 400 220">
          <path d="M200 66L170 206h60z" fill="#8d6e63" stroke="#3e2723" strokeWidth="3" />
          <rect x="120" y="204" width="160" height="12" rx="5" fill="#3e2723" />
          <line x1={left.x} y1={left.y} x2={right.x} y2={right.y} stroke="#3e2723" strokeWidth="9" strokeLinecap="round" />
          <circle cx="200" cy="66" r="9" fill="#ffca28" stroke="#3e2723" strokeWidth="3" />
          {hanger(left)}
          {hanger(right)}
          <text x={left.x - (beside > 0 ? 18 : 0)} y={left.y + 66} textAnchor="middle" fontSize={FONT[thing.size]}>
            {thing.emoji}
          </text>
          {Array.from({ length: beside }, (_, i) => (
            <Cube key={i} x={left.x + 26} y={left.y + 51 - i * 19} />
          ))}
          {/* Rows of five, so a load is easy to count. */}
          {Array.from({ length: pan }, (_, i) => (
            <Cube key={i} x={right.x - 49 + (i % 5) * 20} y={right.y + 51 - Math.floor(i / 5) * 19} />
          ))}
        </svg>
      </div>
      <div className="cb-line">
        <button
          type="button"
          className="cb-btn"
          aria-label={word("add")}
          disabled={locked || pan >= CUBE_PAN_MAX}
          draggable={!locked}
          onDragStart={(e) => e.dataTransfer.setData("text/plain", DRAG)}
          onClick={() => load(pan + 1)}
        >
          <span aria-hidden="true">＋ 🟨</span>
        </button>
        <button type="button" className="cb-btn" aria-label={word("remove")} disabled={locked || pan <= 0} onClick={() => load(pan - 1)}>
          <span aria-hidden="true">－ 🟨</span>
        </button>
      </div>
      <div className="cb-line" role="group" aria-label={word("answer")}>
        <span className="cb-ask" aria-hidden="true">
          {thing.emoji} = ? 🟨
        </span>
        {Array.from({ length: CUBE_SAY_MAX }, (_, i) => i + 1).map((n) => (
          <button
            key={n}
            type="button"
            className="cb-btn"
            aria-label={`${word("number")} ${String(n)}`}
            aria-pressed={said === n}
            disabled={locked}
            onClick={() => {
              setSaid(n);
              announce(`${word("number")} ${String(n)}`);
            }}
          >
            {n}
          </button>
        ))}
      </div>
      <div className="cb-line">
        <button type="button" className="fg-go" disabled={locked || said === null} onClick={() => send(`p${String(pan)}s${String(said)}`)}>
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
