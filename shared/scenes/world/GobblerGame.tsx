import { useRef, useState, type PointerEvent } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { GobblerGame as GobblerData } from "./types.js";

const CSS = `
.fg--w-gobbler .gb-mouth{width:min(80vw,300px);padding:.4rem;border-radius:28px;border:4px solid transparent}
.fg--w-gobbler .gb-over{border-color:var(--c2);background:color-mix(in srgb,var(--c2) 25%,white)}
.fg--w-gobbler .gb-mouth svg{display:block;width:100%;height:auto}
.fg--w-gobbler .gb-tummy{display:flex;justify-content:center;gap:.5rem;min-height:60px;margin:0;padding:0;list-style:none}
.fg--w-gobbler .gb-tummy li{width:60px;height:60px;border-radius:50%;background:#fff;border:3px dashed var(--c1);display:grid;place-items:center}
.fg--w-gobbler .gb-tummy svg{width:46px;height:46px}
.fg--w-gobbler .gb-pile{display:flex;flex-wrap:wrap;justify-content:center;gap:.5rem;width:min(94vw,520px);padding:.6rem;border-radius:22px;background:#fff;border:4px solid var(--c1)}
.fg--w-gobbler .gb-piece{width:88px;height:88px;padding:2px;border:0;border-radius:18px;background:transparent;cursor:grab;touch-action:none;position:relative}
.fg--w-gobbler .gb-piece:focus-visible{outline:4px solid var(--ink)}
.fg--w-gobbler .gb-piece svg{display:block;width:100%;height:100%;pointer-events:none}
.fg--w-gobbler .gb-drag{z-index:5;cursor:grabbing;filter:drop-shadow(0 8px 4px rgba(0,0,0,.3))}
.fg--w-gobbler .gb-gone{visibility:hidden}
.fg--w-gobbler .gb-how{margin:0;font-weight:800;color:var(--ink);text-align:center}
.fg--w-gobbler .gb-hear{min-height:48px;padding:.3rem 1.2rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
`;

const COLOURS = ["#e5484d", "#2f7fd8", "#f2a007", "#2e9e5b", "#8e4ec6"];
type Piece = GobblerData["pieces"][number];

function Shape({ piece }: { piece: Piece }) {
  const paint = { fill: COLOURS[piece.colour], stroke: "#1f2933", strokeWidth: 3, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="-50 -50 100 100" aria-hidden="true">
      <g transform={`scale(${piece.scale}) rotate(${piece.angle})`}>
        {piece.points.length > 0 ? <polygon points={piece.points.map((p) => p.join(",")).join(" ")} {...paint} /> : <ellipse rx={piece.rx} ry={piece.ry} {...paint} />}
      </g>
    </svg>
  );
}

/** The Gobbler: a round sea creature with a wide open mouth. */
function Gobbler({ full }: { full: boolean }) {
  return (
    <svg viewBox="0 0 200 150" aria-hidden="true">
      <path d="M20 145C5 60 45 12 100 12s95 48 80 133Z" fill="var(--c1)" />
      <circle cx="68" cy="42" r="17" fill="#fff" />
      <circle cx="132" cy="42" r="17" fill="#fff" />
      <circle cx="70" cy="46" r="7" fill="#1f2933" />
      <circle cx="130" cy="46" r="7" fill="#1f2933" />
      {full ? (
        <path d="M55 92q45 40 90 0" fill="none" stroke="#1f2933" strokeWidth="8" strokeLinecap="round" />
      ) : (
        <>
          <ellipse cx="100" cy="104" rx="62" ry="36" fill="#3b1220" />
          <path d="M55 80l10 15 12-20ZM123 75l12 20 10-15Z" fill="#fff" />
          <ellipse cx="100" cy="126" rx="30" ry="12" fill="#e5707e" />
        </>
      )}
    </svg>
  );
}

/** Reads the order aloud for children who cannot read yet; silent where the browser has no speech. */
function speak(text: string, lang: string): void {
  if (typeof window.speechSynthesis === "undefined" || typeof window.SpeechSynthesisUtterance === "undefined") return;
  const line = new window.SpeechSynthesisUtterance(text);
  line.lang = lang;
  line.rate = 0.85;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(line);
}

/** Feed the Shape Gobbler: drag (or tap) the shapes it names into its mouth. A wrong shape ends the turn. */
export function GobblerGame({ scene, outcome, onAnswer }: SceneRendererProps<GobblerData>) {
  useGameStyles("w-gobbler", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { pieces, order, words, skin, ui, ariaLabel } = scene;
  const [eaten, setEaten] = useState<Piece[]>([]);
  const [drag, setDrag] = useState<{ id: string; x: number; y: number; over: boolean } | null>(null);
  const start = useRef<{ id: string; x: number; y: number } | null>(null);
  const dragged = useRef(false);
  const mouth = useRef<HTMLDivElement>(null);
  const done = eaten.length >= order.length;

  const feed = (piece: Piece): void => {
    if (locked || done) return;
    const wanted = [...order];
    for (const e of eaten) wanted.splice(wanted.indexOf(e.kind), 1);
    announce(words[piece.kind]);
    if (!wanted.includes(piece.kind)) {
      send(piece.kind);
      return;
    }
    const next = [...eaten, piece];
    setEaten(next);
    if (next.length === order.length) send(next.map((p) => p.kind).sort().join("+"));
  };

  const overMouth = (e: PointerEvent): boolean => {
    const box = mouth.current?.getBoundingClientRect();
    return box !== undefined && e.clientX >= box.left && e.clientX <= box.right && e.clientY >= box.top && e.clientY <= box.bottom;
  };

  const move = (e: PointerEvent): void => {
    const from = start.current;
    if (from === null) return;
    const x = e.clientX - from.x;
    const y = e.clientY - from.y;
    if (!dragged.current && Math.hypot(x, y) < 8) return;
    dragged.current = true;
    setDrag({ id: from.id, x, y, over: overMouth(e) });
  };

  const drop = (e: PointerEvent, piece: Piece): void => {
    if (start.current === null) return;
    start.current = null;
    setDrag(null);
    if (dragged.current && overMouth(e)) feed(piece);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-gobbler">
      <button type="button" className="gb-hear" onClick={() => speak(ariaLabel, words.lang)}>
        {"🔊 "}
        {words.hear}
      </button>
      <div ref={mouth} className={`gb-mouth${drag?.over === true ? " gb-over" : ""}`} role="img" aria-label={words.mouth}>
        <Gobbler full={done} />
      </div>
      <ul className="gb-tummy" aria-label={words.tummy}>
        {order.map((_, i) => {
          const piece = eaten[i];
          return (
            <li key={i} aria-label={piece === undefined ? undefined : words[piece.kind]}>
              {piece === undefined ? null : <Shape piece={piece} />}
            </li>
          );
        })}
      </ul>
      <p className="gb-how">{words.how}</p>
      <div className="gb-pile" role="group" aria-label={words.pile}>
        {pieces.map((piece, i) => {
          const gone = eaten.some((e) => e.id === piece.id);
          const moving = drag?.id === piece.id ? drag : null;
          return (
            <button
              key={piece.id}
              type="button"
              className={`gb-piece${moving === null ? "" : " gb-drag"}${gone ? " gb-gone" : ""}`}
              style={moving === null ? undefined : { transform: `translate(${moving.x}px,${moving.y}px)` }}
              disabled={locked || done || gone}
              aria-label={`${words[piece.kind]} (${i + 1})`}
              onPointerDown={(e) => {
                dragged.current = false;
                start.current = { id: piece.id, x: e.clientX, y: e.clientY };
                e.currentTarget.setPointerCapture?.(e.pointerId);
              }}
              onPointerMove={move}
              onPointerUp={(e) => drop(e, piece)}
              onPointerCancel={() => {
                start.current = null;
                setDrag(null);
              }}
              onClick={(e) => {
                // A drag has already been dealt with on release; a tap or the keyboard feeds the shape here.
                if (dragged.current && e.detail !== 0) return;
                feed(piece);
              }}
            >
              <Shape piece={piece} />
            </button>
          );
        })}
      </div>
      {region}
    </GameShell>
  );
}
