import { useRef, useState, type PointerEvent } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { MarchGateGame as MarchData } from "./types.js";

const CSS = `
.fg--w-marchgate .mg-how{margin:0;font-weight:800;color:var(--ink);text-align:center}
.fg--w-marchgate .mg-gates{display:flex;justify-content:center;gap:.6rem;width:min(94vw,440px)}
.fg--w-marchgate .mg-post{display:flex;flex-direction:column;align-items:center;gap:.3rem;flex:1}
.fg--w-marchgate .mg-gate{width:100%;min-height:96px;border:8px solid var(--c2);border-bottom-width:0;border-radius:999px 999px 0 0;background:var(--c1);color:var(--ink);font-weight:900;font-size:1.15rem;cursor:pointer;padding:.6rem .3rem}
.fg--w-marchgate .mg-gate span{display:inline-block;background:#fff;border-radius:12px;padding:.2rem .6rem}
.fg--w-marchgate .mg-hear{min-width:48px;min-height:48px;border:3px solid var(--c2);border-radius:999px;background:#fff;cursor:pointer;font-size:1.2rem}
.fg--w-marchgate .mg-road{display:flex;flex-direction:column;align-items:center;gap:.4rem;width:min(94vw,440px);padding:.5rem;border-radius:22px;background:#f6e2b3}
.fg--w-marchgate .mg-front{width:180px;height:180px;padding:4px;border:0;border-radius:24px;background:#fff;touch-action:none;cursor:grab;position:relative;z-index:2;box-shadow:0 6px 0 rgba(0,0,0,.18)}
.fg--w-marchgate svg{display:block;width:100%;height:100%;pointer-events:none}
.fg--w-marchgate .mg-queue{display:flex;justify-content:center;gap:.3rem;min-height:40px}
.fg--w-marchgate .mg-wait{width:40px;height:40px;border-radius:10px;background:#fff;opacity:.75}
.fg--w-marchgate .mg-sea{width:min(94vw,440px);min-height:64px;border:4px dashed #1d6fa5;border-radius:18px;background:#bfe6f7;color:#123b55;font-weight:900;font-size:1.1rem;cursor:pointer}
`;

const COLOURS = ["#c2303a", "#1f62b0", "#a35b00", "#1f7a45", "#6f36a8"];
type Marcher = MarchData["marchers"][number];
type Way = MarchData["gates"][number] | "back";

function Shape({ marcher }: { marcher: Marcher }) {
  return (
    <svg viewBox="-50 -50 100 100" aria-hidden="true">
      <path d={marcher.d} transform={`rotate(${marcher.angle})`} fill="none" stroke={COLOURS[marcher.colour]} strokeWidth={6} strokeLinejoin="miter" />
    </svg>
  );
}

/** Reads a gate's name aloud for children who cannot read yet; silent where the browser has no speech. */
function speak(text: string, lang: string): void {
  if (typeof window.speechSynthesis === "undefined" || typeof window.SpeechSynthesisUtterance === "undefined") return;
  const words = new window.SpeechSynthesisUtterance(text);
  words.lang = lang;
  words.rate = 0.85;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(words);
}

/** Which way a swipe of (x, y) pixels points, if it is long enough to mean anything. */
export function swipeWay(x: number, y: number, gates: readonly Way[]): Way | undefined {
  if (y > 50 && y > Math.abs(x)) return "back";
  if (gates.length === 1) return y < -50 ? gates[0] : undefined;
  if (Math.abs(x) <= 40) return undefined;
  return x < 0 ? gates[0] : gates[1];
}

/**
 * Rectangle Gate: shapes march up one at a time. Swipe each one through its gate or back to the sea (or tap the gate).
 * A wrong way ends the turn and sends what the shape really was.
 */
export function MarchGateGame({ scene, outcome, onAnswer }: SceneRendererProps<MarchData>) {
  useGameStyles("w-marchgate", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { marchers, gates, words, skin, ui } = scene;
  const [done, setDone] = useState<Way[]>([]);
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const front = marchers[done.length];

  const move = (way: Way): void => {
    if (locked || front === undefined) return;
    const family: Way = front.kind === "rect" || front.kind === "square" ? "rect" : front.kind === "hex" || front.kind === "bentHex" ? "hex" : "back";
    const right: Way = gates.some((g) => g === family) ? family : "back";
    if (way !== right) return send(`${right === "back" ? "let" : "lost"}_${front.kind}`);
    const next = [...done, way];
    setDone(next);
    announce(way === "back" ? words.back : words.through);
    if (next.length === marchers.length) send(next.join("."));
  };

  const drop = (e: PointerEvent): void => {
    const from = start.current;
    start.current = null;
    setDrag(null);
    if (from === null) return;
    const way = swipeWay(e.clientX - from.x, e.clientY - from.y, gates);
    if (way !== undefined) move(way);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-marchgate">
      <p className="mg-how">{gates.length > 1 ? words.how2 : words.how}</p>
      <div className="mg-gates">
        {gates.map((gate) => (
          <div key={gate} className="mg-post">
            <button type="button" className="mg-gate" disabled={locked || front === undefined} aria-label={words[`gate.${gate}`]} onClick={() => move(gate)}>
              <span>{words[`gate.${gate}`]}</span>
            </button>
            <button type="button" className="mg-hear" aria-label={`${words.hear}: ${words[`gate.${gate}`]}`} onClick={() => speak(words[`gate.${gate}`], words.lang)}>
              🔊
            </button>
          </div>
        ))}
      </div>
      <div className="mg-road" role="group" aria-label={words.line}>
        {front !== undefined && (
          <button
            type="button"
            className="mg-front"
            disabled={locked}
            onClick={() => announce(gates.length > 1 ? words.how2 : words.how)}
            aria-label={`${words.shape} ${done.length + 1}: ${words[`d.${front.kind}`]}`}
            style={drag === null ? undefined : { transform: `translate(${drag.x}px,${drag.y}px)` }}
            onPointerDown={(e) => {
              if (locked) return;
              start.current = { x: e.clientX, y: e.clientY };
              e.currentTarget.setPointerCapture?.(e.pointerId);
            }}
            onPointerMove={(e) => {
              if (start.current !== null) setDrag({ x: e.clientX - start.current.x, y: e.clientY - start.current.y });
            }}
            onPointerUp={drop}
            onPointerCancel={() => {
              start.current = null;
              setDrag(null);
            }}
          >
            <Shape marcher={front} />
          </button>
        )}
        <div className="mg-queue" aria-label={`${words.left}: ${Math.max(0, marchers.length - done.length - 1)}`} role="img">
          {marchers.slice(done.length + 1).map((m) => (
            <span key={m.id} className="mg-wait">
              <Shape marcher={m} />
            </span>
          ))}
        </div>
      </div>
      <button type="button" className="mg-sea" disabled={locked || front === undefined} aria-label={words.back} onClick={() => move("back")}>
        🌊 {words.back}
      </button>
      {region}
    </GameShell>
  );
}
