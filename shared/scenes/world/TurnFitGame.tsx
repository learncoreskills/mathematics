import { useRef, useState, type PointerEvent } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { FIT_POINTS, FIT_SCALES, FIT_TURNS, fitId, type FitPatch } from "../../world-games/turnfit.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { TurnFitGame as TurnFitData } from "./types.js";

const CSS = `
.fg--w-turnfit .tf-sail{width:min(86vw,340px);height:auto;touch-action:none;border-radius:20px;border:4px solid var(--c1);background:repeating-linear-gradient(90deg,#fff7e3,#fff7e3 38px,#f6e8c6 38px,#f6e8c6 41px)}
.fg--w-turnfit .tf-grip{cursor:grab}
.fg--w-turnfit .tf-row{display:flex;flex-wrap:wrap;justify-content:center;gap:.6rem}
.fg--w-turnfit .tf-piece{display:grid;justify-items:center;width:96px;min-height:96px;padding:.2rem;border-radius:16px;border:3px solid var(--c1);background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
.fg--w-turnfit .tf-piece[aria-pressed="true"]{background:var(--c2)}
.fg--w-turnfit .tf-piece svg{width:74px;height:74px}
.fg--w-turnfit .tf-btn{min-width:72px;min-height:56px;padding:.3rem .8rem;border-radius:14px;border:3px solid var(--c1);background:#fff;color:var(--ink);font-size:1.6rem;font-weight:800;cursor:pointer;box-shadow:0 5px 0 rgba(0,0,0,.2)}
.fg--w-turnfit .tf-undo{min-height:48px;padding:.3rem 1.2rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
.fg--w-turnfit button:disabled{opacity:.4;box-shadow:none;cursor:default}
`;

const INK = "#23384a";
/** Distance from the middle of a patch to its drag handle, per size. */
const reach = (size: number): number => FIT_SCALES[size]! * 100 + 22;

const outline = (p: FitPatch): string =>
  FIT_POINTS[p.shape].map(([x, y]) => `${(x * 100 * FIT_SCALES[p.size]!).toFixed(1)},${(y * 100 * FIT_SCALES[p.size]!).toFixed(1)}`).join(" ");

/** Patch the Sail: pick the patch with the hole's shape, then turn and resize it (buttons, or drag its handle). */
export function TurnFitGame({ scene, outcome, onAnswer }: SceneRendererProps<TurnFitData>) {
  useGameStyles("w-turnfit", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [patch, setPatch] = useState<FitPatch | null>(null);
  const [past, setPast] = useState<(FitPatch | null)[]>([]);
  const drag = useRef<FitPatch | null>(null);
  const { hole, pieces, words, skin, ui } = scene;

  const change = (next: FitPatch, said: string): void => {
    setPast([...past, patch]);
    setPatch(next);
    announce(said);
  };
  const turn = (by: number): void => {
    if (patch) change({ ...patch, turn: (patch.turn + by + FIT_TURNS) % FIT_TURNS }, words.turned);
  };
  const resize = (by: number): void => {
    if (patch) change({ ...patch, size: patch.size + by }, words.resized);
  };
  const undo = (): void => {
    setPatch(past[past.length - 1] ?? null);
    setPast(past.slice(0, -1));
  };
  const move = (e: PointerEvent<SVGSVGElement>): void => {
    if (!drag.current || !patch || locked) return;
    const box = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width) * 280 - 140;
    const y = ((e.clientY - box.top) / box.height) * 280 - 140;
    const angle = (Math.atan2(x, -y) * 180) / Math.PI;
    const far = Math.hypot(x, y);
    let size = 0;
    for (let i = 1; i < FIT_SCALES.length; i++) if (Math.abs(far - reach(i)) < Math.abs(far - reach(size))) size = i;
    const next = (Math.round(angle / 45) + FIT_TURNS) % FIT_TURNS;
    if (next !== patch.turn || size !== patch.size) setPatch({ ...patch, turn: next, size });
  };
  const drop = (): void => {
    const from = drag.current;
    drag.current = null;
    if (from && patch && (from.turn !== patch.turn || from.size !== patch.size)) setPast([...past, from]);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-turnfit">
      <svg className="tf-sail" viewBox="-140 -140 280 280" role="img" aria-label={words.sail} onPointerMove={move} onPointerUp={drop} onPointerLeave={drop}>
        <polygon points={outline(hole)} transform={`rotate(${hole.turn * 45})`} fill="#35566e" stroke={INK} strokeWidth="5" strokeDasharray="9 7" strokeLinejoin="round" />
        {patch && (
          <g transform={`rotate(${patch.turn * 45})`}>
            <polygon points={outline(patch)} fill="#f4a259" fillOpacity=".75" stroke="#8a3d0c" strokeWidth="4" strokeLinejoin="round" />
            <line x1="0" y1="0" x2="0" y2={-reach(patch.size)} stroke="#8a3d0c" strokeWidth="3" />
            <circle
              className="tf-grip"
              cx="0"
              cy={-reach(patch.size)}
              r="18"
              fill="#fff"
              stroke="#8a3d0c"
              strokeWidth="5"
              onPointerDown={(e) => {
                e.preventDefault();
                if (!locked) drag.current = patch;
              }}
            />
          </g>
        )}
      </svg>
      <div className="tf-row" role="group" aria-label={words.patches}>
        {pieces.map((p, i) => (
          <button
            key={p.shape}
            type="button"
            className="tf-piece"
            aria-label={`${words.patch} ${i + 1}`}
            aria-pressed={patch?.shape === p.shape}
            disabled={locked}
            onClick={() => {
              if (patch?.shape !== p.shape) change({ ...p }, `${words.patch} ${i + 1}`);
            }}
          >
            <svg viewBox="-100 -100 200 200" aria-hidden="true">
              <polygon points={outline(p)} transform={`rotate(${p.turn * 45})`} fill="#f4a259" stroke="#8a3d0c" strokeWidth="6" strokeLinejoin="round" />
            </svg>
            <span aria-hidden="true">{i + 1}</span>
          </button>
        ))}
      </div>
      <div className="tf-row" role="group" aria-label={words.controls}>
        <button type="button" className="tf-btn" aria-label={words.left} disabled={locked || !patch} onClick={() => turn(-1)}>
          ↺
        </button>
        <button type="button" className="tf-btn" aria-label={words.right} disabled={locked || !patch} onClick={() => turn(1)}>
          ↻
        </button>
        <button type="button" className="tf-btn" aria-label={words.smaller} disabled={locked || !patch || patch.size === 0} onClick={() => resize(-1)}>
          －
        </button>
        <button type="button" className="tf-btn" aria-label={words.bigger} disabled={locked || !patch || patch.size === FIT_SCALES.length - 1} onClick={() => resize(1)}>
          ＋
        </button>
      </div>
      <div className="tf-row">
        <button type="button" className="tf-undo" disabled={locked || past.length === 0} onClick={undo}>
          {ui["undo"]}
        </button>
        <button type="button" className="fg-go" disabled={locked || !patch} onClick={() => patch && send(fitId(patch))}>
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
