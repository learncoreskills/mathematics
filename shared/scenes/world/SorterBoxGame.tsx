import { useRef, useState, type PointerEvent } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { SorterBoxGame as SorterData } from "./types.js";

const CSS = `
.fg--w-sorterbox .so-how{margin:0;font-weight:800;color:var(--ink);text-align:center}
.fg--w-sorterbox .so-toys{display:flex;flex-wrap:wrap;justify-content:center;gap:.5rem;width:min(94vw,460px)}
.fg--w-sorterbox .so-toy{width:88px;height:88px;padding:2px;border:4px solid transparent;border-radius:18px;background:#fff;cursor:grab;touch-action:none;position:relative}
.fg--w-sorterbox .so-toy svg{display:block;width:100%;height:100%;pointer-events:none}
.fg--w-sorterbox .so-picked{border-color:var(--ink);background:#fff6c2}
.fg--w-sorterbox .so-drag{z-index:5;cursor:grabbing;filter:drop-shadow(0 8px 4px rgba(0,0,0,.3))}
.fg--w-sorterbox .so-gone{visibility:hidden}
.fg--w-sorterbox .so-box{display:flex;flex-wrap:wrap;justify-content:center;gap:.6rem;width:min(96vw,480px);padding:.7rem;border-radius:22px;background:var(--c1);box-shadow:0 8px 0 rgba(0,0,0,.2)}
.fg--w-sorterbox .so-slot{display:flex;flex-direction:column;align-items:center;gap:.3rem;flex:1 1 96px}
.fg--w-sorterbox .so-lid{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.3rem;width:100%;min-height:104px;padding:.4rem .2rem;border:4px solid var(--c2);border-radius:18px;background:#fff;color:var(--ink);font-weight:900;font-size:1.1rem;cursor:pointer}
.fg--w-sorterbox .so-hole{width:52px;height:26px;border-radius:50%;background:#1f2933;box-shadow:inset 0 5px 6px #000}
.fg--w-sorterbox .so-basket{border-style:dashed}
.fg--w-sorterbox .so-hear{min-width:48px;min-height:48px;border:3px solid var(--c2);border-radius:999px;background:#fff;cursor:pointer;font-size:1.2rem}
.fg--w-sorterbox .so-in{min-height:1.2rem;font-size:.9rem;letter-spacing:.1em;color:var(--ink)}
`;

const COLOURS = ["#e5484d", "#2f7fd8", "#f2a007", "#2e9e5b", "#8e4ec6"];
type Toy = SorterData["toys"][number];
type Hole = SorterData["lids"][number] | "basket";

function Shape({ toy }: { toy: Toy }) {
  const paint = { fill: COLOURS[toy.colour], stroke: "#1f2933", strokeWidth: 3, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="-50 -50 100 100" aria-hidden="true">
      <g transform={`scale(${toy.scale}) rotate(${toy.angle})`}>
        {toy.points.length > 0 ? <polygon points={toy.points.map((p) => p.join(",")).join(" ")} {...paint} /> : <ellipse rx={toy.rx} ry={toy.ry} {...paint} />}
      </g>
    </svg>
  );
}

/** Reads a name aloud for children who cannot read yet; silent where the browser has no speech. */
function speak(text: string, lang: string): void {
  if (typeof window.speechSynthesis === "undefined" || typeof window.SpeechSynthesisUtterance === "undefined") return;
  const line = new window.SpeechSynthesisUtterance(text);
  line.lang = lang;
  line.rate = 0.85;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(line);
}

/**
 * Shape Sorter Box: drag each toy to the lid with its name (or tap the toy, then the lid). The lids show no outline.
 * A toy that does not belong there ends the turn and sends what the toy really was.
 */
export function SorterBoxGame({ scene, outcome, onAnswer }: SceneRendererProps<SorterData>) {
  useGameStyles("w-sorterbox", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { toys, lids, basket, words, skin, ui } = scene;
  const holes: Hole[] = basket ? [...lids, "basket"] : [...lids];
  const [placed, setPlaced] = useState<Record<string, Hole>>({});
  const [picked, setPicked] = useState<string | null>(null);
  const [drag, setDrag] = useState<{ id: string; x: number; y: number } | null>(null);
  const start = useRef<{ id: string; x: number; y: number } | null>(null);
  const dragged = useRef(false);
  const targets = useRef<Partial<Record<Hole, HTMLButtonElement | null>>>({});

  const drop = (id: string, hole: Hole): void => {
    if (locked || placed[id] !== undefined) return;
    const toy = toys.find((t) => t.id === id)!;
    const right: Hole = toy.kind === "circle" || toy.kind === "triangle" || toy.kind === "square" ? toy.kind : "basket";
    setPicked(null);
    if (hole !== right) return send(`is_${toy.kind}`);
    const next = { ...placed, [id]: hole };
    setPlaced(next);
    announce(words[`hole.${hole}`]);
    if (toys.every((t) => next[t.id] !== undefined)) send(toys.map((t) => next[t.id]).join("."));
  };

  const move = (e: PointerEvent): void => {
    const from = start.current;
    if (from === null) return;
    const x = e.clientX - from.x;
    const y = e.clientY - from.y;
    if (!dragged.current && Math.hypot(x, y) < 8) return;
    dragged.current = true;
    setDrag({ id: from.id, x, y });
  };

  const release = (e: PointerEvent, id: string): void => {
    if (start.current === null) return;
    start.current = null;
    setDrag(null);
    if (!dragged.current) return;
    const hole = holes.find((h) => {
      const box = targets.current[h]?.getBoundingClientRect();
      return box !== undefined && e.clientX >= box.left && e.clientX <= box.right && e.clientY >= box.top && e.clientY <= box.bottom;
    });
    if (hole !== undefined) drop(id, hole);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-sorterbox">
      <p className="so-how">{words.how}</p>
      <div className="so-toys" role="group" aria-label={words.toys}>
        {toys.map((toy, i) => {
          const gone = placed[toy.id] !== undefined;
          const moving = drag?.id === toy.id ? drag : null;
          return (
            <button
              key={toy.id}
              type="button"
              className={`so-toy${picked === toy.id ? " so-picked" : ""}${moving === null ? "" : " so-drag"}${gone ? " so-gone" : ""}`}
              style={moving === null ? undefined : { transform: `translate(${moving.x}px,${moving.y}px)` }}
              disabled={locked || gone}
              aria-pressed={picked === toy.id}
              aria-label={`${words.toy} ${i + 1}: ${words[`d.${toy.kind}`]}`}
              onPointerDown={(e) => {
                dragged.current = false;
                start.current = { id: toy.id, x: e.clientX, y: e.clientY };
                e.currentTarget.setPointerCapture?.(e.pointerId);
              }}
              onPointerMove={move}
              onPointerUp={(e) => release(e, toy.id)}
              onPointerCancel={() => {
                start.current = null;
                setDrag(null);
              }}
              onClick={(e) => {
                // A drag has already been dealt with on release; a tap or the keyboard picks the toy up here.
                if (dragged.current && e.detail !== 0) return;
                setPicked(picked === toy.id ? null : toy.id);
              }}
            >
              <Shape toy={toy} />
            </button>
          );
        })}
      </div>
      <div className="so-box" role="group" aria-label={words.box}>
        {holes.map((hole) => {
          const name = words[`hole.${hole}`];
          const count = Object.values(placed).filter((h) => h === hole).length;
          return (
            <div key={hole} className="so-slot">
              <button
                type="button"
                ref={(el) => {
                  targets.current[hole] = el;
                }}
                className={`so-lid${hole === "basket" ? " so-basket" : ""}`}
                disabled={locked}
                aria-label={`${words.lid} ${name}`}
                onClick={() => {
                  if (picked !== null) drop(picked, hole);
                  else announce(words.how);
                }}
              >
                <span className="so-hole" aria-hidden="true" />
                <span>{name}</span>
              </button>
              <button type="button" className="so-hear" aria-label={`${words.hear}: ${name}`} onClick={() => speak(name, words.lang)}>
                🔊
              </button>
              <span className="so-in" aria-label={`${words.inside}: ${count}`}>
                {"●".repeat(count)}
              </span>
            </div>
          );
        })}
      </div>
      {region}
    </GameShell>
  );
}
