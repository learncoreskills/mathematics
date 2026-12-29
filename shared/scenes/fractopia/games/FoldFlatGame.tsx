import { useRef, useState, type PointerEvent } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { foldLine, judgeFold, marks, offLine, outline, reflect, sidePart, type Point } from "../../../fractopia-games/foldFlat.js";
import { GameShell, useGameStyles, useSubmit } from "./GameShell.js";
import type { FoldFlatGame as Data } from "./types.js";

const CSS = `
.fg--fold-flat .pf-board{position:relative;width:100%;max-width:360px;aspect-ratio:1;touch-action:none}
.fg--fold-flat .pf-board svg{width:100%;height:100%;display:block;overflow:visible;pointer-events:none}
.fg--fold-flat .pf-dough{fill:#ffdf9e;stroke:#8a5520;stroke-width:3;stroke-linejoin:round}
.fg--fold-flat .pf-other{fill:#ffc9a8}
.fg--fold-flat .pf-flap{fill:#e99a4b;fill-opacity:.85;stroke:#6b3a10;stroke-width:3;stroke-linejoin:round}
.fg--fold-flat .pf-under{fill:none;stroke:#3a2e57;stroke-width:2;stroke-dasharray:6 5}
.fg--fold-flat .pf-crease{stroke:#3a2e57;stroke-width:4;stroke-dasharray:2 7;stroke-linecap:round}
.fg--fold-flat .pf-dot{position:absolute;width:48px;height:48px;margin:-24px 0 0 -24px;padding:0;border:0;background:transparent;cursor:pointer;touch-action:none;display:grid;place-items:center}
.fg--fold-flat .pf-dot span{width:20px;height:20px;border-radius:50%;border:3px solid var(--ink);background:#fff;pointer-events:none}
.fg--fold-flat .pf-corner span{width:28px;height:28px;background:var(--c1)}
.fg--fold-flat .pf-dot[aria-pressed="true"] span{background:var(--ink);box-shadow:0 0 0 6px var(--c2)}
.fg--fold-flat .pf-side{position:absolute;transform:translate(-50%,-50%);min-width:56px;min-height:56px;padding:.2rem .7rem;border:3px solid var(--ink);border-radius:999px;background:#fff;color:var(--ink);font:inherit;font-weight:900;white-space:nowrap;cursor:pointer}
.fg--fold-flat .pf-tip{min-height:2.6em;margin:0;text-align:center;font-weight:800}
.fg--fold-flat .pf-row{display:flex;gap:.6rem;justify-content:center;flex-wrap:wrap;min-height:56px}
.fg--fold-flat .pf-open{min-height:52px;padding:.3rem 1.4rem;border:3px solid var(--ink);border-radius:999px;background:#fff;color:var(--ink);font:inherit;font-weight:800;cursor:pointer}
`;

/** Half the width of the board in drawing units. */
const R = 110;
/** A dragged corner snaps to a dot this close. */
const SNAP = 22;

const path = (points: Point[]): string => `${points.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ")}Z`;
const percent = (v: number): string => `${(((v + R) / (2 * R)) * 100).toFixed(2)}%`;
const at = ([x, y]: Point) => ({ left: percent(x), top: percent(y) });
const middle = (p: Point[]): Point => [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length];

/** Pastry Fold: drag a corner onto a dot, look whether the sides match, then tap one part to name it a half. */
export function FoldFlatGame({ scene, outcome, onAnswer }: SceneRendererProps<Data>) {
  useGameStyles("fold-flat", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [held, setHeld] = useState<number | null>(null);
  const [fold, setFold] = useState<{ from: number; to: number } | null>(null);
  const [opened, setOpened] = useState(false);
  const [named, setNamed] = useState<number | null>(null);
  const [finger, setFinger] = useState<Point | null>(null);
  const [dragging, setDragging] = useState(-1);
  const board = useRef<HTMLDivElement>(null);
  const press = useRef<{ x: number; y: number } | null>(null);
  const dragged = useRef(false);
  const { skin, ui, shape, turn, crease } = scene;
  const poly = outline(shape, turn);
  const dots = marks(poly);
  const corner = (i: number): string => `${ui["corner"]} ${i + 1}`;

  const doFold = (from: number, to: number) => {
    setFold({ from, to });
    setHeld(null);
    announce(ui["look"] ?? "");
  };

  const tap = (i: number) => {
    if (locked) return;
    if (held === null) {
      setHeld(i);
      announce(ui["pickDot"] ?? "");
    } else if (held === i) setHeld(null);
    else doFold(held, i);
  };

  const toBoard = (e: PointerEvent): Point | null => {
    const r = board.current?.getBoundingClientRect();
    if (r === undefined || r.width === 0) return null;
    return [((e.clientX - r.left) / r.width) * 2 * R - R, ((e.clientY - r.top) / r.height) * 2 * R - R];
  };
  const nearest = (p: Point, skip: number): number | null => {
    const found = dots.findIndex((d, i) => i !== skip && Math.hypot(d[0] - p[0], d[1] - p[1]) < SNAP);
    return found < 0 ? null : found;
  };

  const down = (i: number) => (e: PointerEvent<HTMLButtonElement>) => {
    dragged.current = false;
    if (locked || held !== null || i >= poly.length) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    press.current = { x: e.clientX, y: e.clientY };
  };
  const move = (i: number) => (e: PointerEvent) => {
    const start = press.current;
    if (start === null || Math.hypot(e.clientX - start.x, e.clientY - start.y) < 10) return;
    dragged.current = true;
    const p = toBoard(e);
    if (p === null) return;
    const snap = nearest(p, i);
    setFinger(snap === null ? p : dots[snap]!);
  };
  const up = (i: number) => (e: PointerEvent) => {
    const start = press.current;
    press.current = null;
    setFinger(null);
    if (start === null || !dragged.current) return;
    const p = toBoard(e);
    const snap = p === null ? null : nearest(p, i);
    if (snap !== null) doFold(i, snap);
  };

  const check = () => {
    if (locked || fold === null) return;
    const verdict = judgeFold(poly, fold.from, fold.to, crease);
    if (verdict !== "half") send(verdict);
    else {
      setOpened(true);
      announce(ui["tapPart"] ?? "");
    }
  };

  const name = (side: number) => {
    if (locked) return;
    setNamed(side);
    announce(ui["named"] ?? "");
    send("half");
  };

  const line = fold === null ? null : foldLine(dots[fold.from]!, dots[fold.to]!);
  // While a corner is dragged the pastry follows the finger.
  const live = finger !== null && dragging >= 0 ? foldLine(dots[dragging]!, finger) : null;
  const shown = opened ? null : (live ?? line);

  const creaseLine = crease === null ? null : foldLine(dots[crease[0]]!, dots[crease[1]]!);
  const creaseEnds = creaseLine === null ? [] : sidePart(poly, creaseLine, 1).filter((p) => Math.abs(offLine(p, creaseLine)) < 0.01);

  const parts: Point[][] = opened && line !== null ? [sidePart(poly, line, 1), sidePart(poly, line, -1)] : [];
  const tip = opened ? (named === null ? ui["tapPart"] : ui["named"]) : fold !== null ? ui["look"] : held !== null ? ui["pickDot"] : ui["pickCorner"];

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="fold-flat">
      <p className="pf-tip">{tip}</p>
      <div className="pf-board" ref={board}>
        <svg viewBox={`${-R} ${-R} ${2 * R} ${2 * R}`} aria-hidden="true">
          {parts.length > 0 ? (
            parts.map((p, i) => <path key={i} className={`pf-dough${i === 1 ? " pf-other" : ""}`} d={path(p)} />)
          ) : shown === null ? (
            <path className="pf-dough" d={path(poly)} />
          ) : (
            <>
              <path className="pf-dough" d={path(sidePart(poly, shown, -1))} />
              <path className="pf-flap" d={path(sidePart(poly, shown, 1).map((p) => reflect(p, shown)))} />
              <path className="pf-under" d={path(sidePart(poly, shown, -1))} />
            </>
          )}
          {shown === null && parts.length === 0 && creaseEnds.length >= 2 && (
            <line className="pf-crease" x1={creaseEnds[0]![0]} y1={creaseEnds[0]![1]} x2={creaseEnds[creaseEnds.length - 1]![0]} y2={creaseEnds[creaseEnds.length - 1]![1]} />
          )}
        </svg>
        {fold === null &&
          dots.map((d, i) => {
            const isCorner = i < poly.length;
            // Before a corner is picked up only corners show; then every dot it can land on.
            if (held === null && finger === null && !isCorner) return null;
            const label = held === null || held === i ? corner(i) : `${ui["dot"]} ${i + 1}`;
            return (
              <button
                key={i}
                type="button"
                className={`pf-dot${isCorner ? " pf-corner" : ""}`}
                style={at(d)}
                aria-label={label}
                aria-pressed={held === i}
                disabled={locked}
                onPointerDown={(e) => {
                  setDragging(i);
                  down(i)(e);
                }}
                onPointerMove={move(i)}
                onPointerUp={up(i)}
                onPointerCancel={() => {
                  press.current = null;
                  setFinger(null);
                }}
                onClick={(e) => {
                  // The click that ends a drag is not a tap; a keyboard click (detail 0) always is.
                  const afterDrag = dragged.current && e.detail !== 0;
                  dragged.current = false;
                  if (!afterDrag) tap(i);
                }}
              >
                <span />
              </button>
            );
          })}
        {parts.map((p, i) => (
          <button key={i} type="button" className="pf-side" style={at(middle(p))} aria-label={`${ui["part"]} ${i + 1}`} disabled={locked} onClick={() => name(i)}>
            {named === null ? "👆" : ui["half"]}
          </button>
        ))}
      </div>
      <div className="pf-row">
        {fold !== null && !opened && (
          <>
            <button type="button" className="pf-open" disabled={locked} onClick={() => setFold(null)}>
              {ui["open"]}
            </button>
            <button type="button" className="fg-go" disabled={locked} onClick={check}>
              {ui["match"]}
            </button>
          </>
        )}
      </div>
      {region}
    </GameShell>
  );
}
