import { useRef, useState, type PointerEvent } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { normalTurn, piecePoints, turnPoints, type Point } from "../../../fractopia-games/cakeCheck.js";
import { GameShell, useGameStyles, useSubmit } from "./GameShell.js";
import type { CakeCheckGame as Data } from "./types.js";

const CSS = `
.fg--cake-check .cc-row{display:flex;gap:.4rem;justify-content:center;width:100%;flex-wrap:wrap}
.fg--cake-check .cc-col{display:flex;flex-direction:column;align-items:center;gap:.35rem;flex:1 1 130px;max-width:190px;min-width:0}
.fg--cake-check .cc-plate{width:100%;aspect-ratio:1;padding:0;border:4px solid #c9b8e8;border-radius:50%;background:#fff;cursor:grab;touch-action:none;position:relative}
.fg--cake-check .cc-plate[aria-pressed="true"]{border-color:var(--c1);border-style:dashed;background:var(--c2)}
.fg--cake-check .cc-plate svg{width:100%;height:100%;display:block;overflow:visible;pointer-events:none}
.fg--cake-check .cc-plate.cc-drag{z-index:5;cursor:grabbing}
.fg--cake-check .cc-cake{fill:#f6c177;stroke:#7b4a2d;stroke-width:3;stroke-linejoin:round}
.fg--cake-check .cc-top{fill:#f48fb1;fill-opacity:.72;stroke:#6a1b4d;stroke-width:3;stroke-dasharray:7 4;stroke-linejoin:round}
.fg--cake-check .cc-num{font-weight:900;font-size:1.1rem}
.fg--cake-check .cc-btn{min-height:48px;width:100%;border:3px solid var(--ink);border-radius:14px;background:#fff;color:var(--ink);font:inherit;font-weight:800;cursor:pointer}
.fg--cake-check .cc-btn:disabled{opacity:.4;cursor:default}
.fg--cake-check .cc-fair{border-color:#1f8a3b;color:#14562a;max-width:340px;align-self:center;font-size:1.15rem}
.fg--cake-check .cc-fair.cc-unfair{border-color:#c4321f;color:#8f2412}
.fg--cake-check .cc-turn{background:var(--color-purple,#7c4dff);border-color:var(--color-purple-dark,#5e35d8);color:#fff;font-size:1.15rem;min-height:56px}
.fg--cake-check .cc-tip{min-height:2.6em;margin:0;text-align:center;font-weight:700}
`;

const VIEW = 170;

function box(points: Point[]): { cx: number; cy: number } {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  return { cx: (Math.min(...xs) + Math.max(...xs)) / 2, cy: (Math.min(...ys) + Math.max(...ys)) / 2 };
}

const path = (points: Point[], dx: number, dy: number): string => `${points.map(([x, y], i) => `${i === 0 ? "M" : "L"}${(x + dx).toFixed(1)} ${(y + dy).toFixed(1)}`).join(" ")}Z`;

interface Drag {
  from: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
}

/** Fair Cake Check: lay one piece on another, then stamp "fair" or point at the bigger piece. */
export function CakeCheckGame({ scene, outcome, onAnswer }: SceneRendererProps<Data>) {
  useGameStyles("cake-check", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [turns, setTurns] = useState<number[]>(() => [...scene.rots]);
  const [held, setHeld] = useState<number | null>(null);
  const [laid, setLaid] = useState<{ top: number; on: number } | null>(null);
  const [tried, setTried] = useState(false);
  const [drag, setDrag] = useState<Drag | null>(null);
  const dragged = useRef(false);
  const { skin, ui, shape, sizes, height } = scene;
  const name = (i: number): string => `${ui["piece"]} ${i + 1}`;
  const rotOf = (i: number, all: number[] = turns): number => normalTurn(shape, all[i]!);
  const aligned = laid !== null && rotOf(laid.top) === rotOf(laid.on);

  const lay = (top: number, on: number) => {
    setLaid({ top, on });
    setHeld(null);
    if (rotOf(top) === rotOf(on)) setTried(true);
    announce(`${name(top)} ${ui["onto"]} ${name(on)}`);
  };

  const tap = (i: number) => {
    if (locked) return;
    if (laid !== null) {
      setLaid(null);
      setHeld(laid.top === i ? null : i);
    } else if (held === null) setHeld(i);
    else if (held === i) setHeld(null);
    else lay(held, i);
  };

  const turn = (i: number) => {
    if (locked) return;
    const next = turns.map((r, k) => (k === i ? (r + 90) % 360 : r));
    setTurns(next);
    if (laid !== null && rotOf(laid.top, next) === rotOf(laid.on, next)) setTried(true);
  };

  const down = (i: number) => (e: PointerEvent<HTMLButtonElement>) => {
    dragged.current = false;
    if (locked || laid !== null) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setDrag({ from: i, x: e.clientX, y: e.clientY, dx: 0, dy: 0 });
  };
  const move = (e: PointerEvent) => {
    if (drag !== null) setDrag({ ...drag, dx: e.clientX - drag.x, dy: e.clientY - drag.y });
  };
  const up = (e: PointerEvent) => {
    if (drag === null) return;
    setDrag(null);
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 10) return;
    dragged.current = true;
    const target = document.elementFromPoint?.(e.clientX, e.clientY)?.closest("[data-piece]");
    const all = e.currentTarget.closest(".cc-row");
    if (target == null || all === null || !all.contains(target)) return;
    const on = Number(target.getAttribute("data-piece"));
    if (on !== drag.from) lay(drag.from, on);
  };

  const shapeAt = (i: number): Point[] => turnPoints(piecePoints(shape, sizes[i]!, height), rotOf(i));

  const drawing = (i: number) => {
    const moved = laid?.top === i;
    const own = shapeAt(i);
    const { cx, cy } = box(own);
    const dx = VIEW / 2 - cx;
    const dy = VIEW / 2 - cy;
    const topPoints = laid?.on === i ? shapeAt(laid.top) : null;
    let top = null;
    if (laid !== null && topPoints !== null) {
      // Turned the same way, the two pieces share their anchor corner, so the bigger one sticks out.
      const other = box(topPoints);
      const tx = aligned ? dx : VIEW / 2 - other.cx;
      const ty = aligned ? dy : VIEW / 2 - other.cy;
      top = <path className="cc-top" data-top={laid.top} d={path(topPoints, tx, ty)} />;
    }
    return (
      <svg viewBox={`0 0 ${VIEW} ${VIEW}`} aria-hidden="true" style={drag?.from === i ? { transform: `translate(${drag.dx}px,${drag.dy}px)` } : undefined}>
        {!moved && <path className="cc-cake" d={path(own, dx, dy)} />}
        {top}
      </svg>
    );
  };

  const tip = laid === null ? "" : aligned ? ui["look"] : ui["turnTip"];

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="cake-check">
      <p className="cc-tip">{tip}</p>
      <div className="cc-row">
        {sizes.map((_, i) => (
          <div className="cc-col" key={i}>
            <button
              type="button"
              className={`cc-plate${drag?.from === i ? " cc-drag" : ""}`}
              data-piece={i}
              aria-label={name(i)}
              aria-pressed={held === i}
              disabled={locked}
              onPointerDown={down(i)}
              onPointerMove={move}
              onPointerUp={up}
              onPointerCancel={() => setDrag(null)}
              onClick={() => {
                if (dragged.current) dragged.current = false;
                else tap(i);
              }}
            >
              {drawing(i)}
            </button>
            <span className="cc-num" aria-hidden="true">
              {i + 1}
            </span>
            {scene.turns && (
              <button type="button" className="cc-btn cc-turn" aria-label={`${ui["turn"]} ${i + 1}`} disabled={locked} onClick={() => turn(laid?.on === i ? laid.top : i)}>
                <span aria-hidden="true">🔄</span> {ui["turn"]}
              </button>
            )}
          </div>
        ))}
      </div>
      {laid !== null && (
        <button type="button" className="cc-btn cc-fair" style={{ borderColor: "var(--ink)", color: "var(--ink)" }} disabled={locked} onClick={() => setLaid(null)}>
          {ui["apart"]}
        </button>
      )}
      <button type="button" className="cc-btn cc-fair" disabled={locked || !tried} onClick={() => send("fair")}>
        <span aria-hidden="true">✔ </span>
        {ui["fairSame"]}
      </button>
      <button type="button" className="cc-btn cc-fair cc-unfair" disabled={locked || !tried} onClick={() => send("unfair")}>
        <span aria-hidden="true">✖ </span>
        {ui["notFair"]}
      </button>
      {region}
    </GameShell>
  );
}
