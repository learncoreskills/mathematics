import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { SpringPadsGame as SpringPadsData } from "./types.js";

const CSS = `
.fg--w-springpads .sp-board{width:min(94vw,520px);border-radius:20px;background:color-mix(in srgb,var(--c1) 12%,white);border:4px solid var(--c1)}
.fg--w-springpads .sp-board svg{display:block;width:100%;height:auto}
.fg--w-springpads .sp-move{transition:transform .6s cubic-bezier(.3,1.5,.5,1)}
.fg--w-springpads .sp-btn{display:flex;flex-direction:column;align-items:center;gap:.2rem;min-width:96px;min-height:60px;padding:.4rem .7rem;border:3px solid var(--c1);border-radius:16px;background:#fff;color:var(--ink);font-weight:800;font-size:1.05rem;cursor:pointer}
.fg--w-springpads .sp-btn>svg{width:64px;height:44px}
.fg--w-springpads .sp-drop{flex-direction:row;justify-content:center;border-color:var(--c2)}
.fg--w-springpads .sp-drop>svg{width:40px;height:36px}
.fg--w-springpads .sp-row{display:flex;gap:.7rem;flex-wrap:wrap;justify-content:center}
.fg--w-springpads .sp-in{display:flex;gap:2px;min-height:26px}
.fg--w-springpads .sp-in svg{width:28px;height:26px}
.fg--w-springpads button:disabled{opacity:.55;cursor:default}
@media (prefers-reduced-motion:reduce){.fg--w-springpads .sp-move{transition:none}}
`;

/** The floor the springs stand on, and where an empty pad rests (board units). */
const FLOOR = 206;
const REST = 72;
/** How far one step of weight pushes a pad down. */
const STEP = 20;
/** Scale of a load drawing by size: a load is drawn 48 units wide and 40 high. */
const SCALE = { 1: 0.75, 2: 1.05, 3: 1.4 } as const;

const plateY = (weight: number): number => REST + weight * STEP;

/** A closed load in a 48 x 40 box: nothing on it shows what it weighs. */
function Load({ kind }: { kind: SpringPadsData["loads"][number]["id"] }) {
  if (kind === "box")
    return (
      <g>
        <rect x="2" y="3" width="44" height="37" rx="3" fill="#c98b4b" stroke="#5b3710" strokeWidth="2" />
        <path d="M24 3V40" stroke="#f6e2b8" strokeWidth="7" />
      </g>
    );
  if (kind === "sack")
    return (
      <g>
        <path d="M17 10 L13 2 L35 2 L31 10 C44 16 49 32 43 40 L5 40 C-1 32 4 16 17 10Z" fill="#1565c0" stroke="#0a2f5c" strokeWidth="2" />
        <path d="M15 10H33" stroke="#f6e2b8" strokeWidth="4" />
      </g>
    );
  if (kind === "barrel")
    return (
      <g>
        <path d="M9 2H39C48 14 48 29 39 40H9C0 29 0 14 9 2Z" fill="#2e7d32" stroke="#0f3d13" strokeWidth="2" />
        <path d="M4 13H44M4 30H44" stroke="#cfd8dc" strokeWidth="3" />
      </g>
    );
  return (
    <g>
      <path d="M2 18C2 -2 46 -2 46 18V40H2Z" fill="#f2b705" stroke="#6b4e00" strokeWidth="2" />
      <path d="M2 19H46" stroke="#6b4e00" strokeWidth="3" />
      <rect x="20" y="15" width="8" height="9" rx="2" fill="#6b4e00" />
    </g>
  );
}

function Brick() {
  return (
    <g>
      <rect x="0" y="12" width="56" height="28" rx="2" fill="#c0442c" stroke="#5a1a0d" strokeWidth="2" />
      <path d="M0 26H56M19 12V26M38 12V26M28 26V40" stroke="#f3d5c8" strokeWidth="2" />
    </g>
  );
}

/** A spring with its plate at `y`; the coil is drawn from the empty height and squashed to fit. */
function Pad({ x, y }: { x: number; y: number }) {
  const rest = FLOOR - REST;
  const coil = Array.from({ length: 9 }, (_, i) => `${i % 2 === 0 ? -22 : 22},${-(rest * i) / 8}`).join(" ");
  return (
    <g transform={`translate(${x} 0)`}>
      <g className="sp-move" style={{ transform: `translate(0px, ${FLOOR}px) scale(1, ${(FLOOR - y) / rest})` }}>
        <polyline points={coil} fill="none" stroke="var(--ink)" strokeWidth="5" vectorEffect="non-scaling-stroke" />
      </g>
      <g className="sp-move" style={{ transform: `translate(0px, ${y}px)` }}>
        <rect x="-48" y="0" width="96" height="10" rx="4" fill="var(--c2)" stroke="var(--ink)" strokeWidth="2" />
      </g>
    </g>
  );
}

/** A crate's picture: the brick's pad on the left, and a load's pad lower, level or higher on the right. */
function CrateMark({ bin }: { bin: string }) {
  const y = bin === "heavier" ? 32 : bin === "lighter" ? 10 : 21;
  return (
    <svg viewBox="0 0 64 44" aria-hidden="true">
      <rect x="6" y="11" width="18" height="10" fill="#c0442c" />
      <rect x="3" y="21" width="24" height="5" fill="var(--ink)" />
      <rect x="40" y={y - 10} width="18" height="10" fill="#9e9e9e" />
      <rect x="37" y={y} width="24" height="5" fill="var(--ink)" />
      <path d={`M15 26V42M49 ${y + 5}V42M2 42H62`} stroke="var(--ink)" strokeWidth="2" />
    </svg>
  );
}

/** Spring Pad Sort: drop each load on the spring, compare it with the brick, then pick its crate. */
export function SpringPadsGame({ scene, outcome, onAnswer }: SceneRendererProps<SpringPadsData>) {
  useGameStyles("w-springpads", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { loads, brick, line, bins, words, skin, ui } = scene;
  // The crate picked for each load so far, and whether the next load is on the spring.
  const [sent, setSent] = useState<string[]>([]);
  const [dropped, setDropped] = useState(false);

  const load = loads[sent.length];
  const done = load === undefined;
  const loadY = load !== undefined && dropped ? plateY(load.weight) : REST;

  const drop = (): void => {
    if (load === undefined) return;
    setDropped(true);
    const where = load.weight > brick ? words.lower : load.weight < brick ? words.higher : words.level;
    announce(`${load.name}: ${where}`);
  };
  const choose = (bin: string): void => {
    setSent([...sent, bin]);
    setDropped(false);
  };
  const undo = (): void => {
    setSent(sent.slice(0, -1));
    setDropped(true);
  };
  const scale = load === undefined ? 1 : SCALE[load.size];

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-springpads">
      <div className="sp-board" role="img" aria-label={words.pads}>
        <svg viewBox="0 0 360 214" aria-hidden="true">
          <path d={`M10 ${FLOOR + 2}H350`} stroke="var(--ink)" strokeWidth="4" />
          <Pad x={90} y={plateY(brick)} />
          <g transform={`translate(62 ${plateY(brick) - 40})`}>
            <Brick />
          </g>
          <Pad x={260} y={dropped ? loadY : REST} />
          {load !== undefined && (
            <g key={load.id} className="sp-move" style={{ transform: `translate(260px, ${dropped ? loadY : REST - 14}px)` }}>
              <g transform={`scale(${scale}) translate(-24 -40)`}>
                <Load kind={load.id} />
              </g>
            </g>
          )}
          {line && <path d={`M30 ${plateY(brick)}H330`} stroke="#c0442c" strokeWidth="3" strokeDasharray="9 7" />}
        </svg>
      </div>
      <div className="sp-row">
        {load !== undefined && (
          <button type="button" className="sp-btn sp-drop" disabled={locked || dropped} aria-label={`${words.drop} ${load.name}`} onClick={drop}>
            <svg viewBox="0 0 48 40" aria-hidden="true">
              <Load kind={load.id} />
            </svg>
            <span aria-hidden="true">⬇️</span>
          </button>
        )}
      </div>
      <div className="sp-row" role="group" aria-label={words.crates}>
        {bins.map((b) => (
          <button key={b.id} type="button" className="sp-btn" disabled={locked || done || !dropped} aria-label={b.label} onClick={() => choose(b.id)}>
            <CrateMark bin={b.id} />
            <span>{b.label}</span>
            <span className="sp-in" aria-hidden="true">
              {loads.map((x, i) =>
                sent[i] === b.id ? (
                  <svg key={x.id} viewBox="0 0 48 40">
                    <Load kind={x.id} />
                  </svg>
                ) : null,
              )}
            </span>
          </button>
        ))}
      </div>
      <div className="sp-row">
        <button type="button" className="sp-btn" disabled={locked || sent.length === 0} onClick={undo}>
          {ui["undo"]}
        </button>
        <button type="button" className="fg-go" disabled={locked || !done} onClick={() => send(loads.map((x, i) => `${x.id}=${sent[i]!}`).join(","))}>
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
