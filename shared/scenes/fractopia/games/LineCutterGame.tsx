import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { cutAnswer, maxLines, shareSizes } from "../../../fractopia-games/lineCutter.js";
import { GameShell, useGameStyles, useSubmit } from "./GameShell.js";
import type { LineCutterGame as Data } from "./types.js";

const CSS = `
.fg--line-cutter .lc-crabs{display:flex;gap:.6rem;justify-content:center;margin:0;font-size:2rem;line-height:1}
.fg--line-cutter .lc-board{display:block;width:min(100%,460px);height:auto;touch-action:none;cursor:crosshair;user-select:none}
.fg--line-cutter .lc-board--pizza{width:min(80vw,290px)}
.fg--line-cutter .lc-p0{fill:#ffd36b}
.fg--line-cutter .lc-p1{fill:#ff9f7a}
.fg--line-cutter .lc-p2{fill:#a9dc8f}
.fg--line-cutter .lc-cell{stroke:#8a5520;stroke-width:2}
.fg--line-cutter .lc-crust{fill:none;stroke:#a86b32;stroke-width:6}
.fg--line-cutter .lc-cut{cursor:grab;outline:none}
.fg--line-cutter .lc-line{stroke:#3a2e57;stroke-width:5;stroke-linecap:round}
.fg--line-cutter .lc-knob{fill:#fff;stroke:#3a2e57;stroke-width:4}
.fg--line-cutter .lc-hit{stroke:transparent;stroke-width:22}
.fg--line-cutter .lc-cut:focus .lc-knob{fill:#7c4dff}
.fg--line-cutter .lc-num{font:900 22px sans-serif;fill:#3a2e57;stroke:#fff;stroke-width:5;paint-order:stroke;text-anchor:middle;dominant-baseline:central}
.fg--line-cutter .lc-tip{min-height:1.4em;margin:0;text-align:center;font-weight:800}
.fg--line-cutter .lc-row{display:flex;flex-wrap:wrap;gap:.5rem;justify-content:center}
.fg--line-cutter .lc-btn{min-width:56px;min-height:52px;padding:.3rem 1.1rem;border:3px solid var(--ink);border-radius:999px;background:#fff;color:var(--ink);font:inherit;font-weight:800;cursor:pointer}
.fg--line-cutter button:disabled{opacity:.45;cursor:default}
.fg--line-cutter.fg--wrong .lc-board{animation:fg-shake .4s ease 3}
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
const colour = (i: number, n: number): string => `lc-p${n > 1 && n % 2 === 1 && i === n - 1 ? 2 : i % 2}`;

/** Line Cutter: tap the food to add a knife line, drag or use the arrow keys to move it, then check the shares. */
export function LineCutterGame({ scene, outcome, onAnswer }: SceneRendererProps<Data>) {
  useGameStyles("line-cutter", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { skin, ui, mode, food, shares, heights } = scene;
  const pizza = food === "pizza";
  const columns = heights.length;
  const [lines, setLines] = useState<{ id: number; at: number }[]>([]);
  const nextId = useRef(1);
  const last = useRef<number | null>(null);
  const dragging = useRef<number | null>(null);

  const unit = mode === "plain" ? 30 : 40;
  const width = columns * unit;
  const height = mode === "plain" ? 120 : Math.max(...heights) * unit;
  const first = pizza ? 0 : 1;
  const end = columns - 1;
  const taken = (at: number, except?: number): boolean => lines.some((l) => l.at === at && l.id !== except);
  const full = lines.length >= maxLines(food);
  const at = lines.map((l) => l.at);
  const sizes = shareSizes(food, heights, at);
  const sorted = [...at].sort((a, b) => a - b);

  const add = (position: number): number | null => {
    if (locked || full || taken(position)) return null;
    const id = nextId.current++;
    last.current = id;
    setLines([...lines, { id, at: position }]);
    announce(`${ui["lcLine"]} ${lines.length + 1}`);
    return id;
  };

  const move = (id: number, position: number) => {
    if (locked || taken(position, id)) return;
    last.current = id;
    setLines(lines.map((l) => (l.id === id ? { ...l, at: position } : l)));
  };

  const remove = (id: number | null) => {
    if (locked || lines.length === 0) return;
    const gone = lines.some((l) => l.id === id) ? id : lines[lines.length - 1]!.id;
    last.current = null;
    setLines(lines.filter((l) => l.id !== gone));
    announce(ui["lcGone"] ?? "");
  };

  /** One place along, jumping over other lines; a sandwich line stops at the ends, a pizza line goes round. */
  const step = (id: number, from: number, by: 1 | -1) => {
    let position = from;
    do {
      position += by;
      if (pizza) position = (position + columns) % columns;
      else if (position < first || position > end) return;
    } while (taken(position, id));
    move(id, position);
  };

  const key = (e: KeyboardEvent, id: number, from: number) => {
    if (e.key === "ArrowRight" || e.key === "ArrowUp") step(id, from, 1);
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown") step(id, from, -1);
    else if (e.key === "Delete" || e.key === "Backspace") remove(id);
    else return;
    e.preventDefault();
  };

  /** Where the pointer is, in places along the food (not yet rounded). */
  const pointed = (e: PointerEvent<SVGSVGElement>): number | null => {
    const box = e.currentTarget.getBoundingClientRect();
    if (box.width === 0) return null;
    if (pizza) {
      const turn = Math.atan2(e.clientY - box.top - box.height / 2, e.clientX - box.left - box.width / 2) / (2 * Math.PI) + 0.25;
      return (((turn % 1) + 1) % 1) * columns;
    }
    return (((e.clientX - box.left) / box.width) * (width + 32) - 16) / unit;
  };

  const snap = (value: number): number => (pizza ? Math.round(value) % columns : Math.min(end, Math.max(first, Math.round(value))));
  const apart = (a: number, b: number): number => (pizza ? Math.min(Math.abs(a - b), columns - Math.abs(a - b)) : Math.abs(a - b));

  const down = (e: PointerEvent<SVGSVGElement>) => {
    const value = pointed(e);
    if (locked || value === null) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const near = lines.filter((l) => apart(l.at, value) < 0.5)[0];
    dragging.current = near ? near.id : add(snap(value));
    if (near) last.current = near.id;
  };

  const drag = (e: PointerEvent<SVGSVGElement>) => {
    const value = pointed(e);
    const id = dragging.current;
    if (id === null || value === null) return;
    const position = snap(value);
    if (lines.some((l) => l.id === id && l.at !== position)) move(id, position);
  };

  const stop = () => {
    dragging.current = null;
  };

  const counted = mode !== "plain" && outcome !== "pending";

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="line-cutter">
      <p className="lc-crabs" role="img" aria-label={`${ui["lcCrabs"]} ${shares}`}>
        {Array.from({ length: shares }, (_, i) => (
          <span key={i}>🦀</span>
        ))}
      </p>
      <svg
        className={`lc-board lc-board--${food}`}
        viewBox={pizza ? "-108 -108 216 216" : `-16 -28 ${width + 32} ${height + 40}`}
        role="group"
        aria-label={ui["lcBoard"]}
        // A shorter unmarked sandwich is drawn shorter.
        style={mode === "plain" && !pizza ? { width: `min(${((width + 32) / 392) * 100}%, ${((width + 32) / 392) * 460}px)` } : undefined}
        onPointerDown={down}
        onPointerMove={drag}
        onPointerUp={stop}
        onPointerCancel={stop}
      >
        {pizza ? (
          <g aria-hidden="true">
            {sorted.length < 2 ? (
              <circle className="lc-p0" r={R} />
            ) : (
              sorted.map((from, i) => <polygon key={from} className={colour(i, sorted.length)} points={sector(from / columns, (sorted[i + 1] ?? sorted[0]! + columns) / columns)} />)
            )}
            <circle className="lc-crust" r={R} />
          </g>
        ) : (
          <g aria-hidden="true">
            {heights.map((h, x) => {
              const share = sorted.filter((p) => p <= x).length;
              const cells = mode === "plain" ? 1 : h;
              const tall = mode === "plain" ? height : unit;
              return Array.from({ length: cells }, (_, y) => (
                <rect
                  key={`${x}-${y}`}
                  className={`${colour(share, sorted.length + 1)}${mode === "plain" ? "" : " lc-cell"}`}
                  x={x * unit}
                  y={height - (y + 1) * tall}
                  width={mode === "plain" ? unit + 0.5 : unit}
                  height={tall}
                />
              ));
            })}
            {mode === "plain" && <rect className="lc-crust" x="0" y="0" width={width} height={height} />}
          </g>
        )}
        {lines.map((line, i) => {
          const [x, y] = polar(line.at / columns, R + 8);
          const x1 = pizza ? 0 : line.at * unit;
          const y1 = pizza ? 0 : height + 6;
          const x2 = pizza ? x : x1;
          const y2 = pizza ? y : -12;
          return (
            <g
              key={line.id}
              className="lc-cut"
              role="slider"
              tabIndex={locked ? -1 : 0}
              aria-label={`${ui["lcLine"]} ${i + 1}`}
              aria-valuemin={first}
              aria-valuemax={end}
              aria-valuenow={line.at}
              aria-disabled={locked}
              onKeyDown={(e) => key(e, line.id, line.at)}
            >
              <line className="lc-hit" x1={x1} y1={y1} x2={x2} y2={y2} />
              <line className="lc-line" x1={x1} y1={y1} x2={x2} y2={y2} />
              <circle className="lc-knob" cx={x2} cy={y2} r="9" />
            </g>
          );
        })}
        {counted &&
          sizes.map((size, i) => {
            const ends = [0, ...sorted, columns];
            return (
              <text key={i} className="lc-num" x={((ends[i]! + ends[i + 1]!) / 2) * unit} y={height - unit / 2}>
                {size}
              </text>
            );
          })}
      </svg>
      <p className="lc-tip">{pizza ? ui["lcPizzaTip"] : ui["lcTip"]}</p>
      <div className="lc-row">
        <button
          type="button"
          className="lc-btn"
          disabled={locked || full}
          onClick={() => {
            let position = first;
            while (position < end && taken(position)) position++;
            add(position);
          }}
        >
          {ui["lcAdd"]}
        </button>
        <button type="button" className="lc-btn" disabled={locked || lines.length === 0} onClick={() => remove(last.current)}>
          {ui["lcRemove"]}
        </button>
      </div>
      <button type="button" className="fg-go" disabled={locked || sizes.length < 2} onClick={() => send(cutAnswer(sizes))}>
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
