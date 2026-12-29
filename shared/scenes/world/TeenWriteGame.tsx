import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { DIGITS, PAD, STEP, judgeTeen, teenId, type Point } from "../../world-games/teenwrite.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { TeenWriteGame as TeenWriteData } from "./types.js";

const CSS = `
.fg--w-teenwrite .tw-pond{display:flex;flex-wrap:wrap;justify-content:center;gap:8px}
.fg--w-teenwrite .tw-frame{display:grid;grid-template-columns:repeat(5,30px);grid-template-rows:repeat(2,30px);gap:2px;padding:3px;border-radius:8px;background:#57708a}
.fg--w-teenwrite .tw-cell{display:flex;align-items:center;justify-content:center;background:#e8f7ff;font-size:21px;line-height:1}
.fg--w-teenwrite .tw-boxes{display:flex;justify-content:center;gap:10px}
.fg--w-teenwrite .tw-box{width:min(45%,180px);aspect-ratio:${PAD.width}/${PAD.height};border-radius:16px;background:#f6e2b3;box-shadow:0 0 0 3px #8a6a32;touch-action:none;user-select:none;cursor:crosshair}
.fg--w-teenwrite .tw-box:focus-visible{outline:4px solid var(--c1);outline-offset:4px}
.fg--w-teenwrite .tw-box svg{display:block;width:100%;height:100%}
.fg--w-teenwrite .tw-tools{display:flex;flex-wrap:wrap;justify-content:center;gap:10px}
.fg--w-teenwrite .tw-tools button{min-height:48px}
`;

const START: Point = [50, 80];
const MOVES: Record<string, Point> = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  Home: [-1, -1],
  PageUp: [1, -1],
  End: [-1, 1],
  PageDown: [1, 1],
};

interface Stroke {
  box: number;
  points: Point[];
}

const path = (points: readonly Point[]): string => points.map((p) => p.join(",")).join(" ");
const clamp = (v: number, max: number): number => Math.min(max, Math.max(0, v));

/** The faint model digit: a grey shape, an arrow on each long line and a numbered green dot where each stroke starts. */
function Guide({ digit, faded, label }: { digit: number; faded: boolean; label: string }) {
  const strokes = DIGITS[digit]![0]!;
  return (
    <g role="img" aria-label={label} opacity={faded ? 0.45 : 1}>
      {strokes.map((stroke, i) => (
        <polyline key={i} points={path(stroke)} fill="none" stroke="#475569" strokeOpacity={0.3} strokeWidth={13} strokeLinecap="round" strokeLinejoin="round" />
      ))}
      {strokes.flatMap((stroke, i) =>
        stroke.slice(1).map(([bx, by], j) => {
          const [ax, ay] = stroke[j]!;
          if (Math.hypot(bx - ax, by - ay) < 28) return null;
          const turn = (Math.atan2(by - ay, bx - ax) * 180) / Math.PI;
          return <path key={`${i}-${j}`} d="M-4 -5L5 0L-4 5Z" fill="#14562a" transform={`translate(${(ax + bx) / 2} ${(ay + by) / 2}) rotate(${turn})`} />;
        }),
      )}
      {/* Two strokes may start at the same place (the 5): the later dot sits beside the earlier one. */}
      {strokes.map((stroke, i) => (
        <g key={i} transform={`translate(${stroke[0]![0] + (strokes.slice(0, i).some((s) => path([s[0]!]) === path([stroke[0]!])) ? 17 : 0)} ${stroke[0]![1]})`}>
          <circle r={8} fill="#c9efb4" stroke="#14562a" strokeWidth={2} />
          <text textAnchor="middle" dy="3.5" fontSize={10} fontWeight={800} fill="#14562a">
            {i + 1}
          </text>
        </g>
      ))}
    </g>
  );
}

export function TeenWriteGame({ scene, outcome, onAnswer }: SceneRendererProps<TeenWriteData>) {
  useGameStyles("w-teenwrite", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { number, mode, words, skin, ui, ariaLabel } = scene;
  // The strokes live in a ref too, so that fast pencil moves never read a stale list.
  const ink = useRef<Stroke[]>([]);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const cursors = useRef<Point[]>([START, START]);
  const penDown = useRef<boolean[]>([false, false]);
  const finger = useRef<number | null>(null);
  const [focus, setFocus] = useState<number | null>(null);
  const [, redraw] = useState(0);
  const digits = [1, number % 10];

  const keep = (next: Stroke[]): void => {
    ink.current = next;
    setStrokes(next);
  };
  const extend = (box: number, point: Point): void => {
    const at = ink.current.map((s) => s.box).lastIndexOf(box);
    keep(ink.current.map((s, i) => (i === at ? { box, points: [...s.points, point] } : s)));
  };
  const lift = (): void => {
    finger.current = null;
    penDown.current = [false, false];
    redraw((n) => n + 1);
  };

  const where = (e: PointerEvent<HTMLDivElement>): Point | undefined => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return undefined;
    return [clamp(((e.clientX - rect.left) / rect.width) * PAD.width, PAD.width), clamp(((e.clientY - rect.top) / rect.height) * PAD.height, PAD.height)];
  };

  const press = (box: number, e: PointerEvent<HTMLDivElement>): void => {
    const point = where(e);
    if (locked || point === undefined) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    lift();
    finger.current = box;
    keep([...ink.current, { box, points: [point] }]);
  };
  const slide = (box: number, e: PointerEvent<HTMLDivElement>): void => {
    const point = where(e);
    if (locked || finger.current !== box || point === undefined) return;
    extend(box, point);
  };

  const key = (box: number, e: KeyboardEvent<HTMLDivElement>): void => {
    if (locked) return;
    const move = MOVES[e.key];
    const from = cursors.current[box]!;
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      const down = !penDown.current[box];
      penDown.current[box] = down;
      if (down) keep([...ink.current, { box, points: [from] }]);
      announce(down ? words.down : words.up);
    } else if (move !== undefined) {
      e.preventDefault();
      const next: Point = [clamp(from[0] + move[0] * STEP, PAD.width), clamp(from[1] + move[1] * STEP, PAD.height)];
      cursors.current[box] = next;
      if (penDown.current[box]) extend(box, next);
    } else return;
    redraw((n) => n + 1);
  };

  const say = (): void => {
    if (typeof window.speechSynthesis === "undefined" || typeof window.SpeechSynthesisUtterance === "undefined") return;
    const line = new window.SpeechSynthesisUtterance(ariaLabel);
    line.lang = words.lang;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(line);
  };

  const clear = (next: Stroke[]): void => {
    lift();
    keep(next);
  };
  const empty = !strokes.some((s) => s.points.length > 1);

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-teenwrite">
      <div className="tw-tools">
        <button type="button" className="fg-go" onClick={say}>
          <span aria-hidden="true">🔊 </span>
          {words.hear}
        </button>
      </div>
      {mode === "fish" ? (
        <div className="tw-pond" role="group" aria-label={words.pond}>
          {[0, 1].map((frame) => (
            <div key={frame} className="tw-frame">
              {Array.from({ length: 10 }, (_, i) => (
                <span key={i} className="tw-cell">
                  {frame * 10 + i < number ? (
                    <span role="img" aria-label={words.fish}>
                      🐟
                    </span>
                  ) : null}
                </span>
              ))}
            </div>
          ))}
        </div>
      ) : null}
      <div className="tw-boxes">
        {[0, 1].map((box) => {
          const own = strokes.filter((s) => s.box === box);
          const [x, y] = cursors.current[box]!;
          // Tracing shows the grey digits from the start; after a wrong try every tier shows them as help.
          const guide = mode === "trace" || outcome === "wrong";
          return (
            <div
              key={box}
              className="tw-box"
              role="application"
              tabIndex={0}
              aria-label={`${words.box} ${box + 1}. ${words.keys}`}
              onPointerDown={(e) => press(box, e)}
              onPointerMove={(e) => slide(box, e)}
              onPointerUp={lift}
              onPointerCancel={lift}
              onKeyDown={(e) => key(box, e)}
              onFocus={() => setFocus(box)}
              onBlur={() => setFocus(null)}
            >
              <svg viewBox={`0 0 ${PAD.width} ${PAD.height}`}>
                <g aria-hidden="true" stroke="#8a6a32" strokeWidth={1}>
                  <line x1={4} x2={96} y1={PAD.top} y2={PAD.top} />
                  <line x1={4} x2={96} y1={PAD.middle} y2={PAD.middle} strokeDasharray="4 4" />
                  <line x1={4} x2={96} y1={PAD.bottom} y2={PAD.bottom} strokeWidth={2} />
                </g>
                {guide ? <Guide digit={digits[box]!} faded={own.length > 0} label={words.guide} /> : null}
                <g aria-hidden="true" data-ink={own.length}>
                  {own.map((s, i) => (
                    <polyline key={i} points={path(s.points)} fill="none" stroke="#4a3310" strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
                  ))}
                </g>
                {focus === box ? <circle aria-hidden="true" cx={x} cy={y} r={4} fill={penDown.current[box] ? "#4a3310" : "#fff"} stroke="#1d4ed8" strokeWidth={2} /> : null}
              </svg>
            </div>
          );
        })}
      </div>
      <div className="tw-tools">
        <button type="button" className="fg-go" disabled={locked || strokes.length === 0} onClick={() => clear(ink.current.slice(0, -1))}>
          {ui["undo"]}
        </button>
        <button type="button" className="fg-go" disabled={locked || strokes.length === 0} onClick={() => clear([])}>
          {ui["reset"]}
        </button>
        <button
          type="button"
          className="fg-go"
          disabled={locked || empty}
          onClick={() => send(teenId(judgeTeen(number, [0, 1].map((box) => ink.current.filter((s) => s.box === box).map((s) => s.points))), number))}
        >
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
