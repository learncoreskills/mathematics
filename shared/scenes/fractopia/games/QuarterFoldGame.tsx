import { useRef, useState, type PointerEvent } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { reflect, sidePart, type FoldLine, type Point } from "../../../fractopia-games/foldFlat.js";
import { QUARTER_SHAPES, creaseAt, foldTwice, onLine, type QuarterPiece } from "../../../fractopia-games/quarterFold.js";
import { GameShell, useGameStyles, useSubmit } from "./GameShell.js";
import type { QuarterFoldGame as Data } from "./types.js";

const CSS = `
.fg--quarter-fold .qf-board{width:100%;max-width:340px;aspect-ratio:1;touch-action:none;cursor:grab}
.fg--quarter-fold .qf-board svg{width:100%;height:100%;display:block}
.fg--quarter-fold .qf-dough{fill:#ffdf9e;stroke:#8a5520;stroke-width:3;stroke-linejoin:round}
.fg--quarter-fold .qf-flap{fill:#e99a4b;fill-opacity:.85;stroke:#6b3a10;stroke-width:2.5;stroke-linejoin:round}
.fg--quarter-fold .qf-ghost{fill:none;stroke:#8a5520;stroke-width:1.5;stroke-dasharray:3 6;opacity:.5}
.fg--quarter-fold .qf-line{stroke:#3a2e57;stroke-width:4;stroke-dasharray:9 7;stroke-linecap:round}
.fg--quarter-fold .qf-mark{stroke:#3a2e57;stroke-width:3;stroke-dasharray:2 6;stroke-linecap:round}
.fg--quarter-fold .qf-named{fill:#ff9f7a}
.fg--quarter-fold .qf-tip{min-height:2.6em;margin:0;text-align:center;font-weight:800}
.fg--quarter-fold .qf-row{display:flex;gap:.6rem;justify-content:center;flex-wrap:wrap}
.fg--quarter-fold .qf-btn{min-width:56px;min-height:52px;padding:.3rem 1rem;border:3px solid var(--ink);border-radius:999px;background:#fff;color:var(--ink);font:inherit;font-weight:800;cursor:pointer}
.fg--quarter-fold .qf-btn:disabled{opacity:.45;cursor:default}
.fg--quarter-fold .qf-btn[aria-pressed="true"]{background:var(--ink);color:#fff}
.fg--quarter-fold .qf-order{display:flex;align-items:center;gap:.5rem;margin:0;font-weight:800}
.fg--quarter-fold .qf-order svg{width:56px;height:56px}
`;

/** Half the width of the board in drawing units (a turned shape fits). */
const R = 105;

const path = (points: Point[]): string => `${points.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ")}Z`;

/** One quarter of the ordered shape, drawn small. */
const PIECES: Record<QuarterPiece, Point[]> = {
  blocks: [[-20, -20], [20, -20], [20, 20], [-20, 20]],
  strips: [[-8, -32], [8, -32], [8, 32], [-8, 32]],
  triangles: [[-32, 14], [32, 14], [0, -18]],
};

/** The two ends of a line where it crosses a part of the pastry. */
function ends(part: Point[], line: FoldLine): [Point, Point] | null {
  const hits = sidePart(part, line, 1).filter((p) => onLine(p, line));
  return hits.length < 2 ? null : [hits[0]!, hits[hits.length - 1]!];
}

export function QuarterFoldGame({ scene, outcome, onAnswer }: SceneRendererProps<Data>) {
  useGameStyles("quarter-fold", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { skin, ui, shape, turn, angles, step, reach, start, target } = scene;
  const [folds, setFolds] = useState<{ angle: number; at: number }[]>([]);
  const [line, setLine] = useState(start[0]);
  const [opened, setOpened] = useState(false);
  const [naming, setNaming] = useState(false);
  const [tag, setTag] = useState<"half" | "quarter" | "whole" | null>(null);
  const [named, setNamed] = useState<number | null>(null);
  const board = useRef<SVGSVGElement>(null);
  const dragging = useRef(false);

  const sheet = QUARTER_SHAPES[shape];
  // What is folded so far, and the flap that the last fold laid on top.
  let folded = sheet;
  let flap: Point[] = [];
  for (const f of folds) {
    const crease = creaseAt(folded, f.angle, f.at, step);
    flap = sidePart(folded, crease, 1).map((p) => reflect(p, crease));
    folded = sidePart(folded, crease, -1);
  }
  const current = folds.length < 2 ? creaseAt(folded, line.angle, line.at, step) : null;
  const currentEnds = current === null ? null : ends(folded, current);
  const result = opened ? foldTwice(scene, folds[0]!, folds[1]!) : null;

  const fold = () => {
    if (locked || folds.length >= 2) return;
    setFolds([...folds, line]);
    if (folds.length === 0) setLine(start[1]);
    announce((folds.length === 0 ? ui["qfAgain"] : ui["qfOpenNow"]) ?? "");
  };

  const slide = (by: number) => {
    if (locked) return;
    const at = Math.min(reach[1], Math.max(reach[0], line.at + by));
    setLine({ ...line, at });
  };

  const rotate = () => {
    if (locked) return;
    setLine({ ...line, angle: angles[(angles.indexOf(line.angle) + 1) % angles.length]! });
  };

  /** The place of the line nearest to the finger. */
  const follow = (e: PointerEvent) => {
    const r = board.current?.getBoundingClientRect();
    if (locked || current === null || r === undefined || r.width === 0) return;
    const x = ((e.clientX - r.left) / r.width) * 2 * R - R;
    const y = ((e.clientY - r.top) / r.height) * 2 * R - R;
    const t = (-turn * Math.PI) / 180;
    const p: Point = [x * Math.cos(t) - y * Math.sin(t), x * Math.sin(t) + y * Math.cos(t)];
    const a = (line.angle * Math.PI) / 180;
    const along = folded.map(([px, py]) => px * Math.cos(a) + py * Math.sin(a));
    const lo = Math.min(...along);
    const hi = Math.max(...along);
    const k = Math.round((p[0] * Math.cos(a) + p[1] * Math.sin(a) - (lo + hi) / 2) / ((step * (hi - lo)) / 2));
    setLine({ ...line, at: Math.min(reach[1], Math.max(reach[0], k)) });
  };

  const unfold = () => {
    setFolds([]);
    setLine(start[0]);
    setOpened(false);
    setNaming(false);
    setTag(null);
  };

  const check = () => {
    if (locked || result === null) return;
    if (result.verdict !== "quarter") send(result.verdict);
    else {
      setNaming(true);
      announce(ui["qfPickName"] ?? "");
    }
  };

  const name = (part: number) => {
    if (locked || tag === null) return;
    setNamed(part);
    send(tag);
  };

  const words = { half: ui["qfTagHalf"], quarter: ui["qfTagQuarter"], whole: ui["qfTagWhole"] };
  const tip = naming
    ? tag === null
      ? ui["qfPickName"]
      : ui["qfTapPart"]
    : opened
      ? ui["qfLook"]
      : folds.length === 2
        ? ui["qfOpenNow"]
        : folds.length === 1
          ? ui["qfAgain"]
          : ui["qfSlide"];

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="quarter-fold">
      {target !== null && (
        <p className="qf-order">
          <span>{ui["qfOrder"]}</span>
          <svg viewBox="-36 -36 72 72" aria-hidden="true">
            <path className="qf-dough" d={path(PIECES[target])} />
          </svg>
          <span>{ui[`qfPiece_${target}`]}</span>
        </p>
      )}
      <p className="qf-tip">{tip}</p>
      <div
        className="qf-board"
        onPointerDown={(e) => {
          if (current === null) return;
          dragging.current = true;
          e.currentTarget.setPointerCapture?.(e.pointerId);
          follow(e);
        }}
        onPointerMove={(e) => {
          if (dragging.current) follow(e);
        }}
        onPointerUp={() => {
          dragging.current = false;
        }}
        onPointerCancel={() => {
          dragging.current = false;
        }}
      >
        <svg ref={board} viewBox={`${-R} ${-R} ${2 * R} ${2 * R}`} aria-hidden={naming ? undefined : true}>
          <g transform={`rotate(${turn})`}>
            {result === null ? (
              <>
                {folds.length > 0 && <path className="qf-ghost" d={path(sheet)} />}
                <path className="qf-dough" d={path(folded)} />
                {flap.length >= 3 && <path className="qf-flap" d={path(flap)} />}
                {currentEnds !== null && <line className="qf-line" x1={currentEnds[0][0]} y1={currentEnds[0][1]} x2={currentEnds[1][0]} y2={currentEnds[1][1]} />}
              </>
            ) : (
              result.parts.map((part, i) => (
                <path
                  key={i}
                  className={`qf-dough${named === i ? " qf-named" : ""}`}
                  d={path(part)}
                  onClick={() => name(i)}
                  {...(naming ? { role: "button", tabIndex: 0, "aria-label": `${ui["qfPart"]} ${i + 1}` } : {})}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      name(i);
                    }
                  }}
                />
              ))
            )}
          </g>
        </svg>
      </div>
      <div className="qf-row">
        {folds.length < 2 && (
          <>
            <button type="button" className="qf-btn" aria-label={ui["qfBack"]} disabled={locked || line.at <= reach[0]} onClick={() => slide(-1)}>
              <span aria-hidden="true">➖</span>
            </button>
            <button type="button" className="qf-btn" disabled={locked} onClick={rotate}>
              <span aria-hidden="true">🔄 </span>
              {ui["qfTurn"]}
            </button>
            <button type="button" className="qf-btn" aria-label={ui["qfOn"]} disabled={locked || line.at >= reach[1]} onClick={() => slide(1)}>
              <span aria-hidden="true">➕</span>
            </button>
            <button type="button" className="fg-go" disabled={locked} onClick={fold}>
              {ui["qfFold"]}
            </button>
          </>
        )}
        {folds.length === 2 && !opened && (
          <button
            type="button"
            className="fg-go"
            disabled={locked}
            onClick={() => {
              setOpened(true);
              announce(ui["qfLook"] ?? "");
            }}
          >
            {ui["qfOpen"]}
          </button>
        )}
        {folds.length > 0 && !naming && (
          <button type="button" className="qf-btn" disabled={locked} onClick={unfold}>
            {ui["qfRedo"]}
          </button>
        )}
        {opened && !naming && (
          <button type="button" className="fg-go" disabled={locked} onClick={check}>
            {ui["qfReady"]}
          </button>
        )}
        {naming &&
          (["half", "quarter", "whole"] as const).map((t) => (
            <button key={t} type="button" className="qf-btn" aria-pressed={tag === t} disabled={locked} onClick={() => setTag(t)}>
              {words[t]}
            </button>
          ))}
      </div>
      {region}
    </GameShell>
  );
}
