import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { centre, cutFits, judgeSplit, splitPieces, type Cut, type PieceName, type Point } from "../../world-games/splitter.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { SplitterGame as SplitterData } from "./types.js";

const CSS = `
.fg--w-splitter .sp-bench{position:relative;width:min(92vw,360px);border-radius:20px;border:4px solid var(--c1);background:#f4ead2}
.fg--w-splitter .sp-bench svg{width:100%;height:100%;display:block}
.fg--w-splitter .sp-dot{position:absolute;width:48px;height:48px;transform:translate(-50%,-50%);border:0;background:transparent;padding:0;cursor:pointer}
.fg--w-splitter .sp-dot span{display:block;width:18px;height:18px;margin:auto;border-radius:50%;border:4px solid #23384a;background:#fff;box-sizing:border-box}
.fg--w-splitter .sp-dot[aria-pressed="true"] span{width:30px;height:30px;background:#ffd23f}
.fg--w-splitter .sp-row{display:flex;flex-wrap:wrap;justify-content:center;gap:.6rem}
.fg--w-splitter .sp-tool{min-height:56px;min-width:56px;padding:.3rem .9rem;border-radius:14px;border:3px solid var(--c1);background:#fff;color:var(--ink);font-weight:800;font-size:1.05rem;cursor:pointer}
.fg--w-splitter .sp-tool[aria-pressed="true"]{background:var(--c2);box-shadow:inset 0 3px 6px rgba(0,0,0,.25)}
.fg--w-splitter .sp-how{margin:0;text-align:center}
.fg--w-splitter button:disabled{opacity:.4;cursor:default}
`;

const TINTS = ["#f2a65a", "#8fc1e3", "#a8d18d", "#e6a1b8"];
const MARGIN = 0.7;
/** How far back the top and side of a block go, in grid steps. */
const DEEP: Point = [0.35, 0.3];

interface Work {
  cuts: Cut[];
  names: Record<string, PieceName>;
}

const path = (points: Point[]): string => points.map(([x, y]) => `${x},${-y}`).join(" ");
/** A piece keeps its name while it stays the same, even when a neighbour's cut adds a point on its edge. */
const pieceKey = (piece: Point[]): string => centre(piece).map((v) => v.toFixed(3)).join(":");
const sameDot = (a: Point, b: Point): boolean => a[0] === b[0] && a[1] === b[1];
const sameCut = (a: Cut, b: Cut): boolean => (sameDot(a[0], b[0]) && sameDot(a[1], b[1])) || (sameDot(a[0], b[1]) && sameDot(a[1], b[0]));

/** House Splitter: cut a picture (or a block model) from dot to dot into simple pieces, then name each piece. */
export function SplitterGame({ scene, outcome, onAnswer }: SceneRendererProps<SplitterData>) {
  useGameStyles("w-splitter", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [from, setFrom] = useState<number | null>(null);
  const [brush, setBrush] = useState<PieceName | null>(null);
  const [work, setWork] = useState<Work>({ cuts: [], names: {} });
  const [past, setPast] = useState<Work[]>([]);
  const { outline, dots, blocks, pieces: want, names, tint, words, skin, ui } = scene;

  const pieces = splitPieces(outline, work.cuts);
  const colour = TINTS[tint] ?? TINTS[0]!;
  const wide = Math.max(...outline.map((p) => p[0])) + 2 * MARGIN;
  const high = Math.max(...outline.map((p) => p[1])) + 2 * MARGIN;
  const nameOf = (piece: Point[]): PieceName | undefined => work.names[pieceKey(piece)];
  const shown = (id: PieceName | undefined): string => names.find((n) => n.id === id)?.name ?? "?";

  const change = (next: Work, said: string): void => {
    setPast([...past, work]);
    setWork(next);
    announce(said);
  };
  const tapDot = (i: number): void => {
    if (from === null || from === i) {
      setFrom(from === i ? null : i);
      if (from === null) announce(words.cutting);
      return;
    }
    const cut: Cut = [dots[from]!, dots[i]!];
    setFrom(null);
    if (work.cuts.some((c) => sameCut(c, cut))) change({ ...work, cuts: work.cuts.filter((c) => !sameCut(c, cut)) }, words.uncut);
    else if (cutFits(outline, cut)) change({ ...work, cuts: [...work.cuts, cut] }, words.cut);
    else announce(words.no);
  };
  const tapPiece = (piece: Point[]): void => {
    if (!brush) {
      announce(words.how);
      return;
    }
    change({ ...work, names: { ...work.names, [pieceKey(piece)]: brush } }, shown(brush));
  };
  const undo = (): void => {
    const last = past[past.length - 1];
    if (!last) return;
    setWork(last);
    setPast(past.slice(0, -1));
    setFrom(null);
    announce(words.uncut);
  };
  const ready = work.cuts.length > 0 && pieces.every((p) => nameOf(p) !== undefined);

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-splitter">
      {/* Narrow figures get a narrower bench, so tall ones stay on the screen. */}
      <div className="sp-bench" style={{ aspectRatio: `${wide} / ${high}`, width: `min(92vw, ${Math.min(360, Math.round(wide * 72))}px)` }}>
        <svg viewBox={`${-MARGIN} ${MARGIN - high} ${wide} ${high}`} role="img" aria-label={words.drawing}>
          {blocks &&
            outline.map((a, i) => {
              const b = outline[(i + 1) % outline.length]!;
              // Going counter-clockwise, an edge shows its depth when it faces up or to the right.
              if ((b[1] - a[1]) * DEEP[0] - (b[0] - a[0]) * DEEP[1] <= 0) return null;
              const back = (p: Point): Point => [p[0] + DEEP[0], p[1] + DEEP[1]];
              return <polygon key={`d${i}`} points={path([a, b, back(b), back(a)])} fill={colour} stroke="#23384a" strokeWidth="0.05" style={{ filter: "brightness(.78)" }} />;
            })}
          <polygon points={path(outline)} fill={colour} stroke="#23384a" strokeWidth="0.08" strokeLinejoin="round" />
          {work.cuts.map(([a, b], i) => (
            <line key={`c${i}`} x1={a[0]} y1={-a[1]} x2={b[0]} y2={-b[1]} stroke="#23384a" strokeWidth="0.09" strokeDasharray="0.18 0.1" />
          ))}
          {work.cuts.length > 0 &&
            pieces.map((piece, i) => {
              const [x, y] = centre(piece);
              return (
                <text key={`n${i}`} x={x} y={-y} textAnchor="middle" dominantBaseline="central" fontSize="0.36" fontWeight="800" fill="#23384a">
                  {i + 1}
                </text>
              );
            })}
        </svg>
        {dots.map((d, i) => (
          <button
            key={`p${i}`}
            type="button"
            className="sp-dot"
            style={{ left: `${((d[0] + MARGIN) / wide) * 100}%`, top: `${((high - MARGIN - d[1]) / high) * 100}%` }}
            aria-label={`${words.dot} ${i + 1}`}
            aria-pressed={from === i}
            disabled={locked}
            onClick={() => tapDot(i)}
          >
            <span aria-hidden="true" />
          </button>
        ))}
      </div>
      <p className="sp-how">{words.how}</p>
      <div className="sp-row" role="group" aria-label={words.names}>
        {names.map((n) => (
          <button key={n.id} type="button" className="sp-tool" aria-pressed={brush === n.id} disabled={locked} onClick={() => setBrush(n.id)}>
            {n.name}
          </button>
        ))}
      </div>
      <div className="sp-row">
        {work.cuts.length > 0 &&
          pieces.map((piece, i) => (
            <button key={`b${i}`} type="button" className="sp-tool" aria-label={`${words.piece} ${i + 1}: ${shown(nameOf(piece))}`} disabled={locked} onClick={() => tapPiece(piece)}>
              {i + 1}: {shown(nameOf(piece))}
            </button>
          ))}
      </div>
      <div className="sp-row">
        <button type="button" className="sp-tool" disabled={locked || past.length === 0} onClick={undo}>
          {ui["undo"]}
        </button>
        <button type="button" className="fg-go" disabled={locked || !ready} onClick={() => send(judgeSplit(outline, work.cuts, pieces.map(nameOf), want, blocks))}>
          {words.done}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
