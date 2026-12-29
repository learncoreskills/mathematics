import { useRef, useState, type PointerEvent } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import type { RopePiece } from "../../world-games/shaperopes.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { ShapeRopesGame as RopesData } from "./types.js";

const ROW = 76;

const CSS = `
.fg--w-shaperopes .sr-how{margin:0;font-weight:800;color:var(--ink);text-align:center}
.fg--w-shaperopes .sr-heads{display:flex;justify-content:space-between;width:min(94vw,380px);font-weight:900;color:var(--ink)}
.fg--w-shaperopes .sr-heads span{width:96px;text-align:center}
.fg--w-shaperopes .sr-board{display:flex;width:min(94vw,380px)}
.fg--w-shaperopes .sr-side{display:grid;grid-auto-rows:1fr;justify-items:center;align-items:center;width:96px;flex:none;border-radius:18px}
.fg--w-shaperopes .sr-boats{background:#bfe4f5}
.fg--w-shaperopes .sr-posts{background:#f6e2b3}
.fg--w-shaperopes .sr-tile{width:80px;height:68px;padding:2px;border:3px solid var(--c1);border-radius:16px;background:#fff;cursor:pointer;touch-action:none}
.fg--w-shaperopes .sr-boats .sr-tile{border-radius:16px 16px 34px 34px}
.fg--w-shaperopes .sr-tile[aria-pressed="true"]{border-color:var(--ink);box-shadow:0 0 0 4px var(--c2)}
.fg--w-shaperopes .sr-tile svg{display:block;width:100%;height:100%;pointer-events:none}
.fg--w-shaperopes .sr-ropes{flex:1;min-width:0}
`;

const COLOURS = ["#c2303a", "#1f62b0", "#a35b00", "#1f7a45", "#6f36a8"];

type Side = "boat" | "post";
interface End {
  side: Side;
  index: number;
}

function Shape({ piece }: { piece: RopePiece }) {
  const paint = { fill: COLOURS[piece.colour], stroke: COLOURS[piece.colour], strokeWidth: 2 };
  return (
    <svg viewBox="-50 -50 100 100" aria-hidden="true">
      <g transform={`scale(${piece.scale}) rotate(${piece.angle})`}>
        {piece.points.length === 0 ? (
          <ellipse rx={piece.rx} ry={piece.ry} {...paint} />
        ) : (
          <polygon points={piece.points.map((p) => p.join(",")).join(" ")} {...paint} />
        )}
      </g>
    </svg>
  );
}

/**
 * Same Shape Ropes: tap (or drag) from a boat to the post with the same shape. A wrong rope ends the turn; the answer is
 * sent when every boat is tied.
 */
export function ShapeRopesGame({ scene, outcome, onAnswer }: SceneRendererProps<RopesData>) {
  useGameStyles("w-shaperopes", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { boats, posts, words, skin, ui } = scene;
  const [held, setHeld] = useState<End | null>(null);
  /** Post index of each tied boat. */
  const [ropes, setRopes] = useState<Record<number, number>>({});
  const drag = useRef<End | null>(null);

  const height = posts.length * ROW;
  const tiedPosts = new Set(Object.values(ropes));
  const isTied = (side: Side, index: number): boolean => (side === "boat" ? ropes[index] !== undefined : tiedPosts.has(index));

  const tie = (b: number, p: number): void => {
    if (locked || isTied("boat", b) || isTied("post", p)) return;
    const boat = boats[b]!;
    const post = posts[p]!;
    const next = { ...ropes, [b]: p };
    setRopes(next);
    setHeld(null);
    if (boat.kind !== post.kind) return send(boat.colour === post.colour ? "colour" : `want_${boat.kind}`);
    announce(words.tied);
    if (Object.keys(next).length === boats.length) send(boats.map((_, i) => posts[next[i]!]!.id).join("."));
  };

  const join = (a: End, b: End): void => (a.side === "boat" ? tie(a.index, b.index) : tie(b.index, a.index));

  const choose = (end: End): void => {
    if (held !== null && held.side !== end.side) return join(held, end);
    setHeld(held?.index === end.index ? null : end);
    announce(words.picked);
  };

  const drop = (event: PointerEvent): void => {
    const from = drag.current;
    drag.current = null;
    if (from === null || typeof document.elementFromPoint !== "function") return;
    const under = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("[data-rope-end]");
    const [side, index] = under?.dataset["ropeEnd"]?.split(":") ?? [];
    if (side !== undefined && side !== from.side) join(from, { side: side as Side, index: Number(index) });
  };

  const column = (side: Side, pieces: RopePiece[]) => (
    <div className={`sr-side sr-${side}s`} role="group" aria-label={words[`${side}s`]} style={{ height }}>
      {pieces.map((piece, index) => {
        const tied = isTied(side, index);
        return (
          <button
            key={piece.id}
            type="button"
            className="sr-tile"
            data-rope-end={`${side}:${index}`}
            disabled={locked || tied}
            aria-pressed={held?.side === side && held.index === index}
            aria-label={`${words[side]} ${index + 1}: ${words[`d.${piece.kind}`]}, ${words[`c.${piece.colour}`]}${tied ? `, ${words.tied}` : ""}`}
            onPointerDown={() => {
              drag.current = { side, index };
            }}
            onPointerUp={drop}
            onClick={() => choose({ side, index })}
          >
            <Shape piece={piece} />
          </button>
        );
      })}
    </div>
  );

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-shaperopes">
      <p className="sr-how">{words.how}</p>
      <div className="sr-heads" aria-hidden="true">
        <span>🌊 {words.boats}</span>
        <span>🏖️ {words.posts}</span>
      </div>
      <div className="sr-board">
        {column("boat", boats)}
        <svg className="sr-ropes" viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" height={height} aria-hidden="true">
          {Object.entries(ropes).map(([b, p]) => (
            <line
              key={b}
              x1={0}
              y1={((Number(b) + 0.5) * height) / boats.length}
              x2={100}
              y2={((p + 0.5) * height) / posts.length}
              stroke="#8a5a2b"
              strokeWidth={6}
              strokeLinecap="round"
              strokeDasharray={boats[Number(b)]!.kind === posts[p]!.kind ? undefined : "4 12"}
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </svg>
        {column("post", posts)}
      </div>
      {region}
    </GameShell>
  );
}
