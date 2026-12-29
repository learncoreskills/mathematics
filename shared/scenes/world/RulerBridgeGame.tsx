import { useRef, useState, type PointerEvent as ReactPointerEvent } from "react";

import { useAnnounce } from "@learncoreskills/activity-ui";
import type { SceneRendererProps } from "@learncoreskills/activity-ui";

import { BOARD, HALF, RULER_START, STEP, TURN, edgePoint, judgeBridges, normalAngle, strokeOn, type Ruler, type Stroke } from "../../world-games/rulerbridge.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { RulerBridgeGame as RulerBridgeData } from "./types.js";

const CSS = `
.fg--w-rulerbridge .rb-board{display:block;width:min(96vw,640px);background:#d6f0fb;border:4px solid var(--c1);border-radius:18px;touch-action:none;user-select:none}
.fg--w-rulerbridge .rb-tools{display:flex;flex-wrap:wrap;justify-content:center;gap:.4rem;width:min(96vw,640px)}
.fg--w-rulerbridge .rb-btn{min-width:52px;min-height:52px;border:3px solid var(--c1);border-radius:14px;background:#fff;color:var(--ink);font-size:1.4rem;font-weight:800;cursor:pointer;box-shadow:0 4px 0 rgba(0,0,0,.2)}
.fg--w-rulerbridge .rb-btn:disabled{opacity:.4;cursor:default}
.fg--w-rulerbridge .rb-actions{display:flex;flex-wrap:wrap;justify-content:center;gap:.8rem}
`;

type Drag = { kind: "ruler"; dx: number; dy: number } | { kind: "turn" } | { kind: "pen"; from: number };

/** Where the turning knob sits on the ruler: along the edge, and into the ruler's body. */
const KNOB = { t: 70, n: 22 };

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
const snap = (v: number): number => Math.round(v / STEP) * STEP;

/** Ruler Bridge: line the ruler up with two posts, then draw along its edge from one to the other. */
export function RulerBridgeGame({ scene, outcome, onAnswer }: SceneRendererProps<RulerBridgeData>) {
  useGameStyles("w-rulerbridge", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [ruler, setRuler] = useState<Ruler>(RULER_START);
  const [pen, setPen] = useState(0);
  const [from, setFrom] = useState<number | null>(null);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const drag = useRef<Drag | null>(null);
  const board = useRef<SVGSVGElement>(null);
  const { posts, pairs, words, skin, ui } = scene;
  const full = strokes.length >= pairs.length;
  const tip = edgePoint(ruler, pen);
  const live = from === null ? null : strokeOn(ruler, from, pen);

  // Moving or turning the ruler lifts the pencil: a line is only ever drawn along a ruler held still.
  const place = (next: Ruler) => {
    setFrom(null);
    setRuler({ x: clamp(next.x, 0, BOARD.w), y: clamp(next.y, 0, BOARD.h), a: normalAngle(next.a) });
  };
  const draw = (a: number, b: number) => {
    setFrom(null);
    if (a === b || full) return;
    setStrokes([...strokes, strokeOn(ruler, a, b)]);
    announce(`${words.drawn} ${strokes.length + 1}`);
  };

  const spot = (e: ReactPointerEvent<Element>) => {
    const box = board.current?.getBoundingClientRect();
    if (box === undefined) return { x: 0, y: 0 };
    return { x: ((e.clientX - box.left) / (box.width || 1)) * BOARD.w, y: ((e.clientY - box.top) / (box.height || 1)) * BOARD.h };
  };
  const along = (p: { x: number; y: number }): number => {
    const rad = (ruler.a * Math.PI) / 180;
    return clamp(snap((p.x - ruler.x) * Math.cos(rad) + (p.y - ruler.y) * Math.sin(rad)), -HALF, HALF);
  };

  const grab = (kind: Drag["kind"]) => (e: ReactPointerEvent<SVGElement>) => {
    if (locked || (kind === "pen" && full)) return;
    e.preventDefault();
    board.current?.setPointerCapture?.(e.pointerId);
    const p = spot(e);
    if (kind === "ruler") drag.current = { kind, dx: ruler.x - p.x, dy: ruler.y - p.y };
    else if (kind === "turn") drag.current = { kind };
    else {
      const t = along(p);
      drag.current = { kind, from: t };
      setPen(t);
      setFrom(t);
    }
  };
  const move = (e: ReactPointerEvent<SVGSVGElement>) => {
    const d = drag.current;
    if (d === null || locked) return;
    const p = spot(e);
    if (d.kind === "ruler") place({ ...ruler, x: snap(p.x + d.dx), y: snap(p.y + d.dy) });
    else if (d.kind === "turn") {
      const deg = (Math.atan2(p.y - ruler.y, p.x - ruler.x) - Math.atan2(KNOB.n, KNOB.t)) * (180 / Math.PI);
      place({ ...ruler, a: Math.round(deg / TURN) * TURN });
    } else setPen(along(p));
  };
  const drop = (e: ReactPointerEvent<SVGSVGElement>) => {
    const d = drag.current;
    drag.current = null;
    if (d?.kind === "pen" && !locked) draw(d.from, along(spot(e)));
  };

  const button = (label: string, face: string, disabled: boolean, act: () => void) => (
    <button type="button" className="rb-btn" aria-label={label} title={label} disabled={locked || disabled} onClick={act}>
      {face}
    </button>
  );
  const line = (s: Stroke, key: number | string) => (
    <g key={key} strokeLinecap="round" pointerEvents="none">
      <line x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2} stroke="#8a5a2b" strokeWidth={7} />
      <line x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2} stroke="#f0c987" strokeWidth={2} strokeDasharray="6 5" />
    </g>
  );

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-rulerbridge">
      <svg
        ref={board}
        className="rb-board"
        viewBox={`0 0 ${BOARD.w} ${BOARD.h}`}
        role="img"
        aria-label={`${words.board} ${posts.map((p) => p.name).join(", ")}`}
        onPointerMove={move}
        onPointerUp={drop}
        onPointerCancel={() => {
          drag.current = null;
          setFrom(null);
        }}
      >
        <g transform={`translate(${ruler.x} ${ruler.y}) rotate(${ruler.a})`}>
          <rect x={-HALF} y={0} width={HALF * 2} height={38} rx={4} fill="#ffe08a" fillOpacity={0.85} stroke="#8a6d1d" strokeWidth={1} onPointerDown={grab("ruler")} style={{ cursor: "grab" }} />
          {Array.from({ length: 31 }, (_, i) => (
            <line key={i} x1={i * 10 - 150} x2={i * 10 - 150} y1={1} y2={i % 5 === 0 ? 12 : 7} stroke="#8a6d1d" strokeWidth={1} pointerEvents="none" />
          ))}
          <circle cx={KNOB.t} cy={KNOB.n} r={15} fill="#fff" stroke="#8a6d1d" strokeWidth={2} onPointerDown={grab("turn")} style={{ cursor: "grab" }} />
          <text x={KNOB.t} y={KNOB.n + 7} fontSize={20} textAnchor="middle" pointerEvents="none">
            ↻
          </text>
          <rect x={-HALF} y={-24} width={HALF * 2} height={24} fill="transparent" onPointerDown={grab("pen")} style={{ cursor: "crosshair" }} />
        </g>
        {strokes.map((s, i) => line(s, i))}
        {live && line(live, "live")}
        {posts.map((p) => (
          <g key={p.name} pointerEvents="none">
            <circle cx={p.x} cy={p.y} r={9} fill="none" stroke="#c4262e" strokeWidth={3} />
            <circle cx={p.x} cy={p.y} r={3} fill="#c4262e" />
            <text x={p.x} y={p.y - 13} fontSize={24} textAnchor="middle">
              {p.icon}
            </text>
          </g>
        ))}
        <text x={tip.x} y={tip.y} fontSize={26} pointerEvents="none">
          ✏️
        </text>
      </svg>
      <div className="rb-tools" role="group" aria-label={words.tools}>
        {button(words.left, "⬅️", ruler.x <= 0, () => place({ ...ruler, x: ruler.x - STEP }))}
        {button(words.up, "⬆️", ruler.y <= 0, () => place({ ...ruler, y: ruler.y - STEP }))}
        {button(words.down, "⬇️", ruler.y >= BOARD.h, () => place({ ...ruler, y: ruler.y + STEP }))}
        {button(words.right, "➡️", ruler.x >= BOARD.w, () => place({ ...ruler, x: ruler.x + STEP }))}
        {button(words.turnLeft, "↺", false, () => place({ ...ruler, a: ruler.a - TURN }))}
        {button(words.turnRight, "↻", false, () => place({ ...ruler, a: ruler.a + TURN }))}
        {button(words.penBack, "✏️◀", pen <= -HALF, () => setPen(pen - STEP))}
        {button(from === null ? words.penDown : words.penUp, from === null ? "✏️⤓" : "✏️⤒", full, () => (from === null ? setFrom(pen) : draw(from, pen)))}
        {button(words.penOn, "✏️▶", pen >= HALF, () => setPen(pen + STEP))}
      </div>
      <div className="rb-actions">
        <button
          type="button"
          className="rb-btn"
          disabled={locked || (strokes.length === 0 && from === null)}
          onClick={() => {
            if (from === null) setStrokes(strokes.slice(0, -1));
            setFrom(null);
            announce(ui["undo"] ?? "");
          }}
        >
          {ui["undo"]}
        </button>
        <button type="button" className="fg-go" disabled={locked || strokes.length === 0 || from !== null} onClick={() => send(judgeBridges(strokes, posts, pairs))}>
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
