import { useRef, useState, type MouseEvent, type PointerEvent } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { anyFits, code, covered, decode, fits, pieceName, shapeCells, TURNS, type FillPiece, type Quarter } from "../../world-games/jigfill.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { JigFillGame as JigFillData } from "./types.js";

const COLOURS = ["#ff8a65", "#4fc3f7", "#aed581", "#ce93d8", "#ffd54f"];

const CSS = `
.fg--w-jigfill .jf-beach{width:min(94vw,390px);margin:0 auto;padding:10px;border-radius:22px;background:linear-gradient(#bfe6fb,#e4f6fd 40%,#f6dfa4 40%,#eecb7c);color:#17212b;box-sizing:border-box}
.fg--w-jigfill .jf-board{position:relative;margin:0 auto}
.fg--w-jigfill .jf-board>svg{display:block;width:100%;height:100%;overflow:visible}
.fg--w-jigfill .jf-spot{position:absolute;padding:0;border:0;background:transparent;cursor:pointer;touch-action:manipulation}
.fg--w-jigfill .jf-note{min-height:26px;margin:4px 0;text-align:center;font-weight:800}
.fg--w-jigfill .jf-tools{display:flex;justify-content:center;gap:8px;min-height:52px;margin-bottom:6px}
.fg--w-jigfill .jf-tool{min-width:120px;min-height:48px;border:3px solid #17212b;border-radius:14px;background:#fff;color:#17212b;font:inherit;font-weight:800;font-size:17px;cursor:pointer}
.fg--w-jigfill .jf-tray{display:flex;flex-wrap:wrap;justify-content:center;align-items:flex-start;gap:6px;padding:8px;border:4px solid #8a5a2b;border-radius:16px;background:#e7c08a}
.fg--w-jigfill .jf-cell{display:flex;flex-direction:column;align-items:center;gap:4px;width:80px}
.fg--w-jigfill .jf-piece{display:flex;align-items:center;justify-content:center;width:80px;height:80px;padding:0;border:3px solid #17212b;border-radius:14px;background:#fff;cursor:grab;touch-action:none}
.fg--w-jigfill .jf-piece[aria-pressed="true"]{background:#fff3b0;box-shadow:0 0 0 4px #17212b}
.fg--w-jigfill .jf-piece svg{pointer-events:none;overflow:visible}
.fg--w-jigfill .jf-turn{width:80px;height:48px;border:3px solid #17212b;border-radius:14px;background:var(--c2);color:#17212b;font-size:26px;font-weight:800;cursor:pointer}
.fg--w-jigfill button:focus-visible{outline:4px solid #17212b;outline-offset:-4px}
`;

/** The three corners of a quarter triangle. */
function corners([x, y, q]: Quarter): [number, number][] {
  const ring: [number, number][] = [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]];
  return [ring[q]!, ring[(q + 1) % 4]!, [x + 0.5, y + 0.5]];
}

/** A shape made of quarters, with a line round its outside only, so no inner joins show. */
function Blob({ cells, fill, line, dashed }: { cells: Quarter[]; fill: string; line: string; dashed?: boolean }) {
  const edges = new Map<string, [number, number][]>();
  for (const c of cells) {
    const p = corners(c);
    for (let i = 0; i < 3; i++) {
      const ends = [p[i]!, p[(i + 1) % 3]!];
      const key = ends.map(String).sort().join("|");
      if (edges.has(key)) edges.delete(key);
      else edges.set(key, ends);
    }
  }
  return (
    <g>
      {cells.map((c) => (
        <polygon key={code(c)} points={corners(c).join(" ")} fill={fill} stroke={fill} strokeWidth={0.02} />
      ))}
      {[...edges.entries()].map(([key, [a, b]]) => (
        <line key={key} x1={a![0]} y1={a![1]} x2={b![0]} y2={b![1]} stroke={line} strokeWidth={0.05} strokeLinecap="round" strokeDasharray={dashed ? "0.12 0.08" : undefined} />
      ))}
    </g>
  );
}

/** A tray shape, drawn to one scale so that sizes compare truly. */
function Pic({ piece, turn }: { piece: FillPiece; turn: number }) {
  const cells = shapeCells(piece.kind, turn);
  const w = Math.max(...cells.map((c) => c[0])) + 1;
  const h = Math.max(...cells.map((c) => c[1])) + 1;
  return (
    <svg width={w * 32} height={h * 32} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      <Blob cells={cells} fill={COLOURS[piece.colour]!} line="#17212b" />
    </svg>
  );
}

interface Laid { index: number; cells: number[] }
/** A tapped point in grid units; undefined for a keyboard press. */
type Point = { x: number; y: number } | undefined;

/** The quarter of its grid square that a point lies in. */
function quarterAt(x: number, y: number): number {
  const dx = x - Math.floor(x) - 0.5;
  const dy = y - Math.floor(y) - 0.5;
  if (Math.abs(dy) >= Math.abs(dx)) return code([Math.floor(x), Math.floor(y), dy < 0 ? 0 : 2]);
  return code([Math.floor(x), Math.floor(y), dx < 0 ? 3 : 1]);
}

export function JigFillGame({ scene, outcome, onAnswer }: SceneRendererProps<JigFillData>) {
  useGameStyles("w-jigfill", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { target, pieces, canTurn, words, skin, ui } = scene;
  const [laid, setLaid] = useState<Laid[]>([]);
  const [turns, setTurns] = useState<number[]>(() => pieces.map((p) => p.turn));
  const [held, setHeld] = useState<number>();
  const [note, setNote] = useState("");
  const [ghost, setGhost] = useState<number[]>();
  const [done, setDone] = useState(false);
  const board = useRef<HTMLDivElement>(null);
  const dragged = useRef(false);
  const frozen = locked || done;

  const spots = target.map(decode);
  const width = Math.max(...spots.map((c) => c[0])) + 1;
  const height = Math.max(...spots.map((c) => c[1])) + 1;
  const squares = [...new Set(target.map((n) => Math.floor(n / 4)))].map((n) => [n % 8, Math.floor(n / 8)] as const);
  const free = new Set(target);
  for (const l of laid) for (const c of l.cells) free.delete(c);

  const pointOf = (clientX: number, clientY: number): Point => {
    const box = board.current?.getBoundingClientRect();
    if (!box || box.width === 0) return undefined;
    return { x: ((clientX - box.left) / box.width) * width, y: ((clientY - box.top) / box.height) * height };
  };

  /** Where the held shape would go for a tap on grid square (col, row): the nearest place that fits there. */
  const placeFor = (index: number, col: number, row: number, at: Point): number[] | undefined => {
    const piece = pieces[index]!;
    const turn = turns[index]!;
    const options = fits(free, piece.kind, turn)
      .map((o) => ({ ...o, cells: covered(piece.kind, turn, o.x, o.y) }))
      .filter((o) => o.cells.some((c) => Math.floor(c / 4) === row * 8 + col));
    const score = (o: (typeof options)[number]): number => {
      if (!at) return o.x === col && o.y === row ? 0 : 1;
      const points = o.cells.flatMap((c) => corners(decode(c)));
      const cx = points.reduce((s, p) => s + p[0], 0) / points.length;
      const cy = points.reduce((s, p) => s + p[1], 0) / points.length;
      return Math.hypot(cx - at.x, cy - at.y) + (o.cells.includes(quarterAt(at.x, at.y)) ? 0 : 10);
    };
    return options.sort((a, b) => score(a) - score(b))[0]?.cells;
  };

  const say = (text: string): void => {
    setNote(text);
    announce(text);
  };

  const takeBack = (index: number): void => {
    setLaid(laid.filter((l) => l.index !== index));
    say(words.taken);
  };

  const place = (index: number, cells: number[]): void => {
    const next = [...laid, { index, cells }];
    setLaid(next);
    setHeld(undefined);
    setGhost(undefined);
    say(words.placed);
    const left = new Set(free);
    for (const c of cells) left.delete(c);
    const rest = pieces.map((p, i) => ({ ...p, turn: turns[i]! })).filter((_, i) => !next.some((l) => l.index === i));
    if (left.size === 0) {
      setDone(true);
      send("full");
    } else if (!anyFits(left, rest, canTurn)) {
      setDone(true);
      send("stuck");
    }
  };

  const tap = (col: number, row: number, at: Point): void => {
    if (frozen) return;
    const cells = held === undefined ? undefined : placeFor(held, col, row, at);
    if (held !== undefined && cells) return place(held, cells);
    const here = [...laid].reverse().find((l) => (at ? l.cells.includes(quarterAt(at.x, at.y)) : l.cells.some((c) => Math.floor(c / 4) === row * 8 + col)));
    if (here) takeBack(here.index);
    else if (held !== undefined) say(words.nofit);
  };

  const squareUnder = (at: Point): readonly [number, number] | undefined =>
    at && squares.find(([x, y]) => x === Math.floor(at.x) && y === Math.floor(at.y));

  const drag = (e: PointerEvent): void => {
    if (frozen || held === undefined || e.buttons === 0) return;
    const at = pointOf(e.clientX, e.clientY);
    const spot = squareUnder(at);
    if (spot) dragged.current = true;
    setGhost(spot ? placeFor(held, spot[0], spot[1], at) : undefined);
  };

  const drop = (e: PointerEvent): void => {
    setGhost(undefined);
    if (!dragged.current || frozen || held === undefined) return;
    const at = pointOf(e.clientX, e.clientY);
    const spot = squareUnder(at);
    if (!spot) return;
    // A dropped shape never lifts another one out: it goes in, or it stays in the tray.
    const cells = placeFor(held, spot[0], spot[1], at);
    if (cells) place(held, cells);
    else say(words.nofit);
  };

  const pct = (n: number, of: number): string => `${(n / of) * 100}%`;

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-jigfill">
      <div className="jf-beach">
        <div ref={board} className="jf-board" role="group" aria-label={words.board} style={{ width: `min(100%, ${width * 90}px)`, aspectRatio: `${width} / ${height}` }}>
          <svg viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
            <Blob cells={spots} fill="#fff8e1" line="#6d4c1f" dashed />
            {laid.map((l) => (
              <Blob key={l.index} cells={l.cells.map(decode)} fill={COLOURS[pieces[l.index]!.colour]!} line="#17212b" />
            ))}
            {ghost ? (
              <g opacity={0.5}>
                <Blob cells={ghost.map(decode)} fill={COLOURS[pieces[held ?? 0]!.colour]!} line="#17212b" />
              </g>
            ) : null}
          </svg>
          {squares.map(([x, y]) => (
            <button
              key={`${x}-${y}`}
              type="button"
              className="jf-spot"
              style={{ left: pct(x, width), top: pct(y, height), width: pct(1, width), height: pct(1, height) }}
              aria-label={`${words.spot}: ${words.column} ${x + 1}, ${words.row} ${y + 1}`}
              disabled={frozen}
              onClick={(e: MouseEvent) => tap(x, y, e.detail === 0 ? undefined : pointOf(e.clientX, e.clientY))}
            />
          ))}
        </div>
        <p className="jf-note" aria-hidden="true">{note}</p>
        <div className="jf-tools">
          {laid.length > 0 && !frozen ? (
            <button type="button" className="jf-tool" onClick={() => takeBack(laid[laid.length - 1]!.index)}>
              {ui["undo"]}
            </button>
          ) : null}
        </div>
        <div className="jf-tray" role="group" aria-label={words.tray}>
          {pieces.map((p, i) => {
            const used = laid.some((l) => l.index === i);
            return (
              <span key={p.id} className="jf-cell">
                {used ? null : (
                  <button
                    type="button"
                    className="jf-piece"
                    aria-label={pieceName(words, i, p.kind, turns[i]!)}
                    aria-pressed={held === i}
                    disabled={frozen}
                    onPointerDown={(e) => {
                      dragged.current = false;
                      e.currentTarget.setPointerCapture?.(e.pointerId);
                      setHeld(i);
                      setNote("");
                    }}
                    onPointerMove={drag}
                    onPointerUp={drop}
                    onPointerCancel={() => setGhost(undefined)}
                    onClick={() => setHeld(i)}
                  >
                    <Pic piece={p} turn={turns[i]!} />
                  </button>
                )}
                {!used && canTurn && TURNS[p.kind] > 1 ? (
                  <button
                    type="button"
                    className="jf-turn"
                    aria-label={`${words.turn} ${i + 1}`}
                    disabled={frozen}
                    onClick={() => {
                      const turn = (turns[i]! + 1) % TURNS[p.kind];
                      setTurns(turns.map((t, k) => (k === i ? turn : t)));
                      setHeld(i);
                      announce(pieceName(words, i, p.kind, turn));
                    }}
                  >
                    ↻
                  </button>
                ) : null}
              </span>
            );
          })}
        </div>
      </div>
      {region}
    </GameShell>
  );
}
