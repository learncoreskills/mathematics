import { useRef, useState, type PointerEvent as ReactPointerEvent } from "react";

import { useAnnounce } from "@learncoreskills/activity-ui";
import type { SceneRendererProps } from "@learncoreskills/activity-ui";

import { BOARD, MAX_PULL, STEP, across, judgeString, middle } from "../../world-games/stringtight.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { StringTightGame as StringTightData } from "./types.js";

const CSS = `
.fg--w-stringtight .st-board{display:block;width:min(96vw,640px);background:#d6f0fb;border:4px solid var(--c1);border-radius:18px;touch-action:none;user-select:none}
.fg--w-stringtight .st-row{display:flex;flex-wrap:wrap;justify-content:center;gap:.6rem}
.fg--w-stringtight .st-btn{min-width:56px;min-height:56px;border:3px solid var(--c1);border-radius:14px;background:#fff;color:var(--ink);font-size:1.6rem;font-weight:800;cursor:pointer;box-shadow:0 4px 0 rgba(0,0,0,.2)}
.fg--w-stringtight .st-btn[aria-pressed="true"]{background:var(--c2)}
.fg--w-stringtight .st-btn:disabled{opacity:.4;cursor:default}
`;

/** Pull the String Tight: tie a string between two pegs and pull its middle until it is straight. */
export function StringTightGame({ scene, outcome, onAnswer }: SceneRendererProps<StringTightData>) {
  useGameStyles("w-stringtight", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { pegs, from, to, slack, words, skin, ui } = scene;
  const first = scene.mode === "pull" ? (to ?? null) : null;
  const [end, setEnd] = useState<number | null>(first);
  const [pull, setPull] = useState(slack);
  const dragging = useRef(false);
  const board = useRef<SVGSVGElement>(null);

  const a = pegs[from]!;
  const b = end === null ? null : pegs[end]!;
  const mid = b === null ? null : middle(a, b);
  const n = b === null ? null : across(a, b);
  const hand = mid && n ? { x: mid.x + n.x * pull * STEP, y: mid.y + n.y * pull * STEP } : null;

  const move = (next: number) => setPull(Math.max(-MAX_PULL, Math.min(MAX_PULL, next)));
  const tie = (i: number) => {
    if (locked) return;
    setEnd(i);
    setPull(slack);
    announce(`${words.tie}: ${pegs[i]!.name}`);
  };
  const drag = (e: ReactPointerEvent<SVGSVGElement>) => {
    const box = board.current?.getBoundingClientRect();
    if (!dragging.current || locked || !box || !mid || !n) return;
    const x = ((e.clientX - box.left) / (box.width || 1)) * BOARD.w;
    const y = ((e.clientY - box.top) / (box.height || 1)) * BOARD.h;
    move(Math.round(((x - mid.x) * n.x + (y - mid.y) * n.y) / STEP));
  };
  const stop = () => {
    dragging.current = false;
  };

  /** A button that pulls the middle one step; its arrow and name point the way the string goes. */
  const pullButton = (sign: 1 | -1) => {
    const way = n === null ? { x: 0, y: sign } : { x: n.x * sign, y: n.y * sign };
    const name = Math.abs(way.y) >= Math.abs(way.x) ? (way.y > 0 ? words.down : words.up) : way.x > 0 ? words.right : words.left;
    const label = `${words.pull} ${name}`;
    return (
      <button type="button" className="st-btn" aria-label={label} title={label} disabled={locked || end === null || pull * sign >= MAX_PULL} onClick={() => move(pull + sign)}>
        <span aria-hidden="true" style={{ display: "inline-block", transform: `rotate(${(Math.atan2(way.y, way.x) * 180) / Math.PI}deg)` }}>
          ➜
        </span>
      </button>
    );
  };

  // The curve goes through the hand: it is straight exactly when nothing is left to pull.
  const path =
    b && mid && hand ? `M ${a.x} ${a.y} Q ${2 * hand.x - mid.x} ${2 * hand.y - mid.y} ${b.x} ${b.y}` : `M ${a.x} ${a.y} q 28 14 6 30 t 14 24`;

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-stringtight">
      <svg
        ref={board}
        className="st-board"
        viewBox={`0 0 ${BOARD.w} ${BOARD.h}`}
        role="img"
        aria-label={`${words.board} ${pegs.map((p) => p.name).join(", ")}${scene.pearl ? `, ${words.pearl}` : ""}`}
        onPointerMove={drag}
        onPointerUp={stop}
        onPointerCancel={stop}
      >
        {scene.pearl && (
          <g pointerEvents="none">
            <circle cx={scene.pearl.x} cy={scene.pearl.y} r={11} fill="#fff" stroke="#6b4fa0" strokeWidth={3} />
            <circle cx={scene.pearl.x - 3} cy={scene.pearl.y - 3} r={3} fill="#d9c8f5" />
          </g>
        )}
        <path d={path} fill="none" stroke="#8a4b12" strokeWidth={4} strokeLinecap="round" pointerEvents="none" />
        {pegs.map((p, i) => (
          <g key={p.name} onPointerDown={() => scene.mode !== "pull" && i !== from && tie(i)} style={{ cursor: scene.mode !== "pull" && i !== from ? "pointer" : "default" }}>
            <circle cx={p.x} cy={p.y} r={22} fill="transparent" />
            <circle cx={p.x} cy={p.y} r={8} fill={i === from || i === end ? "#8a4b12" : "#fff"} stroke="#5a3410" strokeWidth={3} />
            <text x={p.x} y={p.y - 13} fontSize={24} textAnchor="middle">
              {p.icon}
            </text>
          </g>
        ))}
        {hand && (
          <circle
            cx={hand.x}
            cy={hand.y}
            r={13}
            fill="#ffd34d"
            fillOpacity={0.75}
            stroke="#8a4b12"
            strokeWidth={2}
            style={{ cursor: "grab" }}
            onPointerDown={(e) => {
              if (locked) return;
              e.preventDefault();
              board.current?.setPointerCapture?.(e.pointerId);
              dragging.current = true;
            }}
          />
        )}
      </svg>
      {scene.mode !== "pull" && (
        <div className="st-row" role="group" aria-label={words.pegs}>
          {pegs.map((p, i) =>
            i === from ? null : (
              <button key={p.name} type="button" className="st-btn" aria-label={`${words.tie}: ${p.name}`} aria-pressed={end === i} disabled={locked} onClick={() => tie(i)}>
                {p.icon}
              </button>
            ),
          )}
        </div>
      )}
      <div className="st-row">
        {pullButton(-1)}
        {pullButton(1)}
      </div>
      <div className="st-row">
        <button
          type="button"
          className="st-btn"
          disabled={locked || (end === first && pull === slack)}
          onClick={() => {
            setEnd(first);
            setPull(slack);
            announce(ui["undo"] ?? "");
          }}
        >
          {ui["undo"]}
        </button>
        <button type="button" className="fg-go" disabled={locked || end === null} onClick={() => end !== null && send(judgeString(scene, end, pull))}>
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
