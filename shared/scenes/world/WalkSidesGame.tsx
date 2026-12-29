import { useRef, useState, type PointerEvent } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import type { Point } from "../../world-games/walksides.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { WalkSidesGame as WalkData } from "./types.js";

const CSS = `
.fg--w-walksides .ws-beach{position:relative;width:min(92vw,360px);aspect-ratio:1;border-radius:24px;background:#f6dfa4;border:6px solid #3fa7c9;touch-action:none;user-select:none}
.fg--w-walksides .ws-beach svg{display:block;width:100%;height:100%}
.fg--w-walksides .ws-step{position:absolute;width:48px;height:48px;margin:-24px 0 0 -24px;padding:0;border-radius:50%;border:3px solid var(--ink);background:#fff;font-size:24px;cursor:pointer}
.fg--w-walksides .ws-row{display:flex;flex-wrap:wrap;justify-content:center;gap:10px;margin:10px 0 0}
.fg--w-walksides .ws-num{min-width:60px;min-height:60px;border-radius:18px;border:3px solid var(--ink);background:#fff;color:var(--ink);font-size:28px;font-weight:800;cursor:pointer}
.fg--w-walksides .ws-num[aria-pressed="true"]{background:var(--c2)}
.fg--w-walksides .ws-again{min-height:48px;padding:0 16px;border-radius:24px;border:2px solid var(--ink);background:#fff;color:var(--ink);font-weight:700;cursor:pointer}
.fg--w-walksides .ws-say{margin:8px 0 0;min-height:1.4em;font-weight:800;color:var(--ink);text-align:center}
`;

/** The beach drawing spans this many units each way from its middle. */
const HALF = 62;
/** Two paints in turn, so two walked sides never look like one long side. */
const PAINT = ["#c2410c", "#1d4ed8"];
const percent = (v: number): string => `${((v + HALF) / (2 * HALF)) * 100}%`;
const gap = (a: Point, b: Point): number => Math.hypot(a[0] - b[0], a[1] - b[1]);

export function WalkSidesGame({ scene, outcome, onAnswer }: SceneRendererProps<WalkData>) {
  useGameStyles("w-walksides", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { points, start, washes, choices, words, skin, ui } = scene;
  const n = points.length;
  /** Sides walked so far, and which way round (chosen by the first step). */
  const [walk, setWalk] = useState<{ steps: number; way: 1 | -1 }>({ steps: 0, way: 1 });
  const [chosen, setChosen] = useState<number | null>(null);
  const [say, setSay] = useState("");
  const dragging = useRef(false);

  const done = walk.steps === n;
  const corner = (steps: number, way: 1 | -1): number => (((start + way * steps) % n) + n) % n;
  const crab = points[corner(walk.steps, walk.way)]!;
  const ways: (1 | -1)[] = done || locked ? [] : walk.steps === 0 ? [1, -1] : [walk.way];
  const nextSides = ways.map((way) => ({
    way,
    end: points[corner(walk.steps + 1, way)]!,
    label: walk.steps > 0 ? words.next : way === 1 ? words.one : words.other,
  }));

  const tell = (text: string): void => {
    setSay(text);
    announce(text);
  };

  const step = (way: 1 | -1): void => {
    if (locked || done) return;
    const steps = walk.steps + 1;
    setWalk({ steps, way });
    tell(steps === n ? words.home : words.walked);
  };

  const at = (e: PointerEvent<HTMLDivElement>): Point => {
    const box = e.currentTarget.getBoundingClientRect();
    const unit = (2 * HALF) / (e.currentTarget.clientWidth || 1);
    return [(e.clientX - box.left - e.currentTarget.clientLeft) * unit - HALF, (e.clientY - box.top - e.currentTarget.clientTop) * unit - HALF];
  };

  const drag = (e: PointerEvent<HTMLDivElement>): void => {
    if (!dragging.current) return;
    const finger = at(e);
    const side = nextSides.find((s) => gap(s.end, finger) < 11);
    if (side) step(side.way);
  };

  /** Is side `i` (from corner i to the next) painted now? When the waves wash, only the last walked side stays. */
  const paintOf = (i: number): string | undefined => {
    for (let k = washes ? Math.max(walk.steps - 1, 0) : 0; k < walk.steps; k++) {
      const side = walk.way === 1 ? corner(k, 1) : corner(k + 1, -1);
      if (side === i) return PAINT[k % 2];
    }
    return undefined;
  };

  const flag = points[start]!;
  const out = Math.hypot(flag[0], flag[1]) || 1;

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-walksides">
      <div
        className="ws-beach"
        onPointerDown={(e) => {
          dragging.current = gap(at(e), crab) < 16;
        }}
        onPointerMove={drag}
        onPointerUp={() => {
          dragging.current = false;
        }}
        onPointerCancel={() => {
          dragging.current = false;
        }}
      >
        <svg viewBox={`${-HALF} ${-HALF} ${2 * HALF} ${2 * HALF}`} role="img" aria-label={words.shape}>
          <polygon points={points.map((p) => p.join(",")).join(" ")} fill="#e6c477" />
          {points.map((p, i) => {
            const q = points[(i + 1) % n]!;
            const paint = paintOf(i);
            return (
              <line
                key={i}
                className="ws-side"
                data-walked={paint !== undefined}
                x1={p[0]}
                y1={p[1]}
                x2={q[0]}
                y2={q[1]}
                stroke={paint ?? "#7c5a1e"}
                strokeWidth={paint === undefined ? 2 : 6}
                strokeLinecap="round"
              />
            );
          })}
          {points.map((p, i) => (
            <circle key={i} cx={p[0]} cy={p[1]} r={2.6} fill="#fff" stroke="#3f2d0c" strokeWidth={1} />
          ))}
          <text x={flag[0] + (flag[0] / out) * 9} y={flag[1] + (flag[1] / out) * 9} fontSize={11} textAnchor="middle" dominantBaseline="central" aria-hidden="true">
            🚩
          </text>
          <text x={crab[0]} y={crab[1]} fontSize={13} textAnchor="middle" dominantBaseline="central" aria-hidden="true">
            🦀
          </text>
        </svg>
        {nextSides.map(({ way, end, label }) => (
          <button
            key={way}
            type="button"
            className="ws-step"
            style={{ left: percent((crab[0] + end[0]) / 2), top: percent((crab[1] + end[1]) / 2) }}
            aria-label={label}
            onClick={() => step(way)}
          >
            👣
          </button>
        ))}
      </div>
      <p className="ws-say">{say}</p>
      {done && (
        <>
          <div className="ws-row" role="group" aria-label={words.how}>
            {choices.map((c) => (
              <button
                key={c}
                type="button"
                className="ws-num"
                aria-label={`${words.choose} ${c}`}
                aria-pressed={chosen === c}
                disabled={locked}
                onClick={() => {
                  setChosen(c);
                  send(String(c));
                }}
              >
                {c}
              </button>
            ))}
          </div>
          <div className="ws-row">
            <button
              type="button"
              className="ws-again"
              disabled={locked}
              onClick={() => {
                setWalk({ steps: 0, way: 1 });
                tell(words.near);
              }}
            >
              {words.again}
            </button>
          </div>
        </>
      )}
      {region}
    </GameShell>
  );
}
