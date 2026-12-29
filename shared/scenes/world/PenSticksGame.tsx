import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { canLay, judgePen, onTurtle, straightOn, type Cell } from "../../world-games/pensticks.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { PenSticksGame as PenData } from "./types.js";

const CSS = `
.fg--w-pensticks .ps-sign{margin:0 auto 8px;width:max-content;min-width:72px;padding:2px 18px;border-radius:14px;background:#8a5a2b;color:#fff;border:3px solid var(--ink);font-size:40px;font-weight:900;text-align:center}
.fg--w-pensticks .ps-board{position:relative;width:min(92vw,360px);aspect-ratio:1;margin:0 auto;border-radius:24px;background:#f6dfa4;box-shadow:0 0 0 6px #3fa7c9;touch-action:manipulation;user-select:none}
.fg--w-pensticks .ps-board svg{display:block;width:100%;height:100%}
.fg--w-pensticks .ps-post{position:absolute;width:48px;height:48px;margin:-24px 0 0 -24px;padding:0;border:0;border-radius:50%;background:transparent;cursor:pointer;display:flex;align-items:center;justify-content:center}
.fg--w-pensticks .ps-post span{width:16px;height:16px;border-radius:50%;background:#fff;border:3px solid #5b3a12}
.fg--w-pensticks .ps-post[data-first="true"] span{width:28px;height:28px;background:var(--c2);border-color:var(--ink)}
.fg--w-pensticks .ps-post[data-last="true"] span{background:var(--ink)}
.fg--w-pensticks .ps-post:focus-visible{outline:3px solid var(--ink)}
.fg--w-pensticks .ps-hand{animation:ps-tap 2.4s ease-in-out infinite}
@keyframes ps-tap{0%,25%{transform:translateX(0)}65%,100%{transform:translateX(2px)}}
.fg--w-pensticks .ps-say{margin:8px 0;min-height:1.4em;font-weight:800;color:var(--ink);text-align:center}
.fg--w-pensticks .ps-row{display:flex;justify-content:center;gap:12px}
.fg--w-pensticks .ps-undo{min-height:48px;padding:0 18px;border-radius:24px;border:2px solid var(--ink);background:#fff;color:var(--ink);font-weight:700;cursor:pointer}
.fg--w-pensticks .ps-ready:not(:disabled){animation:ps-glow 1.2s ease-in-out infinite alternate}
@keyframes ps-glow{to{box-shadow:0 0 0 8px var(--c2)}}
@media (prefers-reduced-motion:reduce){.fg--w-pensticks .ps-hand,.fg--w-pensticks .ps-ready:not(:disabled){animation:none}}
`;

/** Paints for neighbouring sides; the third one closes a pen with an odd number of sides. */
const PAINT = ["#c2410c", "#1d4ed8", "#15803d"];

export function PenSticksGame({ scene, outcome, onAnswer }: SceneRendererProps<PenData>) {
  useGameStyles("w-pensticks", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { size, n, turtle, words, skin, ui } = scene;
  const [path, setPath] = useState<number[]>([]);
  const [closed, setClosed] = useState(false);
  const [say, setSay] = useState("");

  const at = (post: number): Cell => [post % size, Math.floor(post / size)];
  const name = (x: number, y: number): string => `${"ABCDE"[x]}${y + 1}`;
  const percent = (v: number): string => `${((v + 0.5) / size) * 100}%`;
  const tell = (text: string): void => {
    setSay(text);
    announce(text);
  };

  const undo = (): void => {
    if (locked || path.length === 0) return;
    if (closed) setClosed(false);
    else setPath(path.slice(0, -1));
    tell(words.removed);
  };

  const tap = (post: number): void => {
    if (locked || closed) return;
    const last = path[path.length - 1];
    if (last === undefined) {
      setPath([post]);
      tell(words.start);
    } else if (post === last) undo();
    // One stick cannot close a pen: going back to the big dot after it needs a corner first.
    else if (post === path[0] && path.length < 3) tell(words.straight);
    else if (!canLay(path, post, size)) tell(path.includes(post) && post !== path[0] ? words.used : words.clash);
    else if (straightOn(path, post, size)) tell(words.straight);
    else if (onTurtle({ size, n, turtle }, last, post)) tell(words.over);
    else if (post === path[0]) {
      setClosed(true);
      tell(words.closed);
    } else {
      setPath([...path, post]);
      tell(words.laid);
    }
  };

  const loop = closed ? [...path, path[0]!] : path;
  // Every stick is one side. Closing an odd number of sides would leave two neighbours alike: the last takes a third paint.
  const colour = (i: number): string => (closed && i === loop.length - 2 && i % 2 === 0 ? PAINT[2]! : PAINT[i % 2]!);
  const [tx, ty] = turtle;

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-pensticks">
      <div className="ps-sign" role="img" aria-label={`${words.sign} ${n}`}>
        {n}
      </div>
      <div className="ps-board">
        <svg viewBox={`-0.5 -0.5 ${size} ${size}`} role="img" aria-label={`${words.board}. ${words.turtle} ${words.between} ${name(tx, ty)} ${words.and} ${name(tx + 1, ty + 1)}`}>
          <text x={tx + 0.5} y={ty + 0.5} fontSize={0.36} textAnchor="middle" dominantBaseline="central">
            🐢
          </text>
          {loop.slice(1).map((post, i) => {
            const a = at(loop[i]!);
            const b = at(post);
            return <line key={i} className="ps-stick" x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={colour(i)} strokeWidth={0.09} strokeLinecap="round" />;
          })}
          {path.length === 0 && !locked && (
            // Before the first tap, a hand shows that a stick goes from one dot to another one, even a far one.
            <g aria-hidden="true">
              <line x1={0} y1={0} x2={2} y2={0} stroke="#7c4a12" strokeWidth={0.06} strokeDasharray="0.12 0.12" />
              <text className="ps-hand" x={0} y={0.22} fontSize={0.36} textAnchor="middle" dominantBaseline="central">
                👆
              </text>
            </g>
          )}
        </svg>
        {Array.from({ length: size * size }, (_, post) => {
          const [x, y] = at(post);
          return (
            <button
              key={post}
              type="button"
              className="ps-post"
              style={{ left: percent(x), top: percent(y) }}
              aria-label={`${words.post} ${name(x, y)}`}
              data-first={post === path[0]}
              data-last={!closed && post === path[path.length - 1]}
              disabled={locked}
              onClick={() => tap(post)}
            >
              <span />
            </button>
          );
        })}
      </div>
      <p className="ps-say">{say}</p>
      <div className="ps-row">
        <button type="button" className="ps-undo" disabled={locked || path.length === 0} onClick={undo}>
          {ui["undo"]}
        </button>
        <button type="button" className="fg-go ps-ready" disabled={locked || !closed} onClick={() => send(judgePen({ size, n, turtle }, path))}>
          {words.done}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
