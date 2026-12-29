import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { cutAnswer } from "../../../fractopia-games/lineCutter.js";
import { wobblySizes } from "../../../fractopia-games/wobblyCut.js";
import { GameShell, useGameStyles, useSubmit } from "./GameShell.js";
import type { WobblyCutGame as Data } from "./types.js";

const CSS = `
.fg--wobbly-cut .wc-friends{display:flex;flex-wrap:wrap;gap:.5rem;justify-content:center;margin:0;font-size:2rem;line-height:1}
.fg--wobbly-cut .wc-board{display:block;width:min(100%,460px);height:auto;touch-action:none;user-select:none}
.fg--wobbly-cut .wc-board--pizza{width:min(80vw,300px)}
.fg--wobbly-cut .wc-p0{fill:#ffd36b}
.fg--wobbly-cut .wc-p1{fill:#ff9f7a}
.fg--wobbly-cut .wc-p2{fill:#a9dc8f}
.fg--wobbly-cut .wc-square{fill:none;stroke:#8a5520;stroke-width:2}
.fg--wobbly-cut .wc-crust{fill:none;stroke:#a86b32;stroke-width:6}
.fg--wobbly-cut .wc-cut{cursor:grab;outline:none}
.fg--wobbly-cut .wc-line{stroke:#3a2e57;stroke-width:6;stroke-linecap:round}
.fg--wobbly-cut .wc-knob{fill:#fff;stroke:#3a2e57;stroke-width:4}
.fg--wobbly-cut .wc-hit{stroke:transparent;stroke-width:28}
.fg--wobbly-cut .wc-cut:focus .wc-knob{fill:#7c4dff}
.fg--wobbly-cut .wc-cut--stuck{cursor:default;opacity:.55}
.fg--wobbly-cut .wc-num{font:900 24px sans-serif;fill:#3a2e57;stroke:#fff;stroke-width:5;paint-order:stroke;text-anchor:middle;dominant-baseline:central}
.fg--wobbly-cut .wc-tip{margin:0;text-align:center;font-weight:800}
.fg--wobbly-cut .wc-btn{min-height:52px;padding:.3rem 1.2rem;border:3px solid var(--ink);border-radius:999px;background:#fff;color:var(--ink);font:inherit;font-weight:800;cursor:pointer}
.fg--wobbly-cut button:disabled{opacity:.45;cursor:default}
.fg--wobbly-cut.fg--wrong .wc-board{animation:fg-shake .4s ease 3}
`;

const R = 90;
/** The point of the pizza `radius` out, `turn` (0..1) of the way round, clockwise from the top. */
const polar = (turn: number, radius: number): [number, number] => {
  const a = (turn - 0.25) * 2 * Math.PI;
  return [radius * Math.cos(a), radius * Math.sin(a)];
};

const sector = (from: number, to: number): string => {
  const steps = Math.ceil((to - from) * 48);
  const arc = Array.from({ length: steps + 1 }, (_, i) => polar(from + ((to - from) * i) / steps, R));
  return [[0, 0], ...arc].map((p) => p.map((v) => v.toFixed(2)).join(",")).join(" ");
};

/** Three colours are enough for neighbouring shares to differ, also round a pizza. */
const colour = (i: number, n: number): string => `wc-p${n > 1 && n % 2 === 1 && i === n - 1 ? 2 : i % 2}`;

/** Fix the Wobbly Cut: drag (or use the arrow keys on) the one wrong line until every share is equal. */
export function WobblyCutGame({ scene, outcome, onAnswer }: SceneRendererProps<Data>) {
  useGameStyles("wobbly-cut", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { skin, ui, food, shares, length, cuts } = scene;
  const pizza = food === "pizza";
  const bar = food === "bar";
  const [at, setAt] = useState<number[]>(cuts);
  const dragging = useRef<number | null>(null);

  const unit = bar ? 40 : 20;
  const width = length * unit;
  const height = bar ? 80 : 120;
  const first = pizza ? 0 : 1;
  const last = length - 1;
  /** The line that has been moved: while it is away from its start, the others stay put. */
  const changed = at.findIndex((p, i) => p !== cuts[i]);
  const stuck = (i: number): boolean => changed !== -1 && changed !== i;
  const taken = (position: number, except: number): boolean => at.some((p, i) => p === position && i !== except);
  const sorted = [...at].sort((a, b) => a - b);
  const sizes = wobblySizes(food, length, at);

  const move = (i: number, position: number) => {
    if (locked || stuck(i) || position === at[i] || taken(position, i)) return;
    setAt(at.map((p, j) => (j === i ? position : p)));
    announce(`${ui["wcLine"]} ${i + 1} ${ui["wcMoved"]}`);
  };

  /** One place along, jumping over other lines; a straight line stops at the ends, a pizza line goes round. */
  const step = (i: number, by: 1 | -1) => {
    let position = at[i]!;
    do {
      position += by;
      if (pizza) position = (position + length) % length;
      else if (position < first || position > last) return;
    } while (taken(position, i));
    move(i, position);
  };

  const key = (e: KeyboardEvent, i: number) => {
    if (e.key === "ArrowRight" || e.key === "ArrowUp") step(i, 1);
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown") step(i, -1);
    else return;
    e.preventDefault();
  };

  /** Where the pointer is, in places along the food (not yet rounded). */
  const pointed = (e: PointerEvent<SVGSVGElement>): number | null => {
    const box = e.currentTarget.getBoundingClientRect();
    if (box.width === 0) return null;
    if (pizza) {
      const turn = Math.atan2(e.clientY - box.top - box.height / 2, e.clientX - box.left - box.width / 2) / (2 * Math.PI) + 0.25;
      return (((turn % 1) + 1) % 1) * length;
    }
    return (((e.clientX - box.left) / box.width) * (width + 40) - 20) / unit;
  };

  const snap = (value: number): number => (pizza ? Math.round(value) % length : Math.min(last, Math.max(first, Math.round(value))));
  const apart = (a: number, b: number): number => (pizza ? Math.min(Math.abs(a - b), length - Math.abs(a - b)) : Math.abs(a - b));

  /** A press picks up the nearest line that may move, if one is close. */
  const down = (e: PointerEvent<SVGSVGElement>) => {
    const value = pointed(e);
    if (locked || value === null) return;
    const near = at
      .map((p, i) => ({ i, far: apart(p, value) }))
      .filter((l) => !stuck(l.i) && l.far <= 1.5)
      .sort((a, b) => a.far - b.far)[0];
    if (near === undefined) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragging.current = near.i;
  };

  const drag = (e: PointerEvent<SVGSVGElement>) => {
    const value = pointed(e);
    if (dragging.current !== null && value !== null) move(dragging.current, snap(value));
  };

  const stop = () => {
    dragging.current = null;
  };

  const ends = [0, ...sorted, length];

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="wobbly-cut">
      <p className="wc-friends" role="img" aria-label={`${ui["wcFriends"]} ${shares}`}>
        {Array.from({ length: shares }, (_, i) => (
          <span key={i}>{skin.hero}</span>
        ))}
      </p>
      <svg
        className={`wc-board wc-board--${food}`}
        viewBox={pizza ? "-112 -112 224 224" : `-20 -30 ${width + 40} ${height + 50}`}
        role="group"
        aria-label={ui["wcBoard"]}
        onPointerDown={down}
        onPointerMove={drag}
        onPointerUp={stop}
        onPointerCancel={stop}
      >
        {pizza ? (
          <g aria-hidden="true">
            {sorted.map((from, i) => (
              <polygon key={from} className={colour(i, sorted.length)} points={sector(from / length, (sorted[i + 1] ?? sorted[0]! + length) / length)} />
            ))}
            <circle className="wc-crust" r={R} />
          </g>
        ) : (
          <g aria-hidden="true">
            {sorted.concat(length).map((end, i) => (
              <rect key={end} className={colour(i, sorted.length + 1)} x={ends[i]! * unit} y="0" width={(end - ends[i]!) * unit} height={height} />
            ))}
            {bar &&
              Array.from({ length: length * 2 }, (_, i) => <rect key={i} className="wc-square" x={Math.floor(i / 2) * unit} y={(i % 2) * unit} width={unit} height={unit} />)}
            <rect className="wc-crust" x="0" y="0" width={width} height={height} />
          </g>
        )}
        {at.map((p, i) => {
          const [x, y] = polar(p / length, R + 10);
          const x1 = pizza ? 0 : p * unit;
          const y1 = pizza ? 0 : height + 6;
          const x2 = pizza ? x : x1;
          const y2 = pizza ? y : -14;
          return (
            <g
              key={i}
              className={`wc-cut${stuck(i) ? " wc-cut--stuck" : ""}`}
              role="slider"
              tabIndex={locked || stuck(i) ? -1 : 0}
              aria-label={`${ui["wcLine"]} ${i + 1}`}
              aria-valuemin={first}
              aria-valuemax={last}
              aria-valuenow={p}
              aria-disabled={locked || stuck(i)}
              onKeyDown={(e) => key(e, i)}
            >
              <line className="wc-hit" x1={x1} y1={y1} x2={x2} y2={y2} />
              <line className="wc-line" x1={x1} y1={y1} x2={x2} y2={y2} />
              <circle className="wc-knob" cx={x2} cy={y2} r="11" />
            </g>
          );
        })}
        {bar &&
          outcome !== "pending" &&
          sizes.map((size, i) => (
            <text key={i} className="wc-num" x={((ends[i]! + ends[i + 1]!) / 2) * unit} y={height / 2}>
              {size * 2}
            </text>
          ))}
      </svg>
      <p className="wc-tip">{ui[cuts.length === 1 ? "wcTipOne" : "wcTip"]}</p>
      <button type="button" className="wc-btn" disabled={locked || changed === -1} onClick={() => setAt(cuts)}>
        {ui["wcBack"]}
      </button>
      <button type="button" className="fg-go" disabled={locked || changed === -1} onClick={() => send(cutAnswer(sizes))}>
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
