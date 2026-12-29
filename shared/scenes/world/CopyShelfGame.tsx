import { useState, type PointerEvent as ReactPointerEvent } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { CopyShelfGame as CopyShelfData } from "./types.js";

const CSS = `
.fg--w-copyshelf .cs-row{display:flex;flex-wrap:wrap;justify-content:center;align-items:flex-start;gap:1rem;width:100%}
.fg--w-copyshelf .cs-unit{display:flex;flex-direction:column;align-items:center;gap:.3rem}
.fg--w-copyshelf .cs-name{margin:0;font-weight:800;color:var(--ink)}
.fg--w-copyshelf .cs-shelf{display:grid;column-gap:0;row-gap:4px;padding:6px 6px 0;border:6px solid #8a5a30;border-bottom-width:2px;border-radius:12px 12px 4px 4px;background:#fbf1e1}
.fg--w-copyshelf .cs-place{width:56px;height:60px;padding:0;display:grid;place-items:end center;border:0;border-bottom:8px solid #8a5a30;background:transparent}
.fg--w-copyshelf button.cs-place{cursor:pointer}
.fg--w-copyshelf button.cs-place .cs-hole{width:46px;height:46px;margin-bottom:1px;border:2px dashed #8a5a30;border-radius:8px;background:#fff}
.fg--w-copyshelf .cs-tray{display:flex;flex-wrap:wrap;justify-content:center;gap:.6rem;padding:.5rem .8rem;border-radius:18px;background:color-mix(in srgb,var(--c2) 30%,white)}
.fg--w-copyshelf .cs-pick{width:62px;height:62px;padding:0;display:grid;place-items:center;border:4px solid transparent;border-radius:14px;background:#fff;cursor:grab;touch-action:none}
.fg--w-copyshelf .cs-pick[aria-pressed="true"]{border-color:var(--ink);transform:translateY(-4px)}
.fg--w-copyshelf .cs-block{display:block;line-height:0;touch-action:none}
.fg--w-copyshelf .cs-off{margin:0;font-weight:700;color:var(--ink);text-align:center}
.fg--w-copyshelf .cs-hear{min-height:48px;padding:.3rem 1.2rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
`;

/** Each block has its own colour and its own white shape. */
const LOOK: Record<string, { fill: string; shape: string }> = {
  r: { fill: "#c92f26", shape: "M24 11a13 13 0 1 0 .01 0Z" },
  b: { fill: "#2157b8", shape: "M24 8 38 24 24 40 10 24Z" },
  y: { fill: "#a86b00", shape: "M24 8 28.5 19 40 19.5 31 27 34 39 24 32.5 14 39 17 27 8 19.5 19.5 19Z" },
  g: { fill: "#1f7a43", shape: "M24 9 40 37H8Z" },
  p: { fill: "#7a3fb0", shape: "M24 40C4 27 7 11 16 11c4 0 7 2 8 6 1-4 4-6 8-6 9 0 12 16-8 29Z" },
};

function Block({ id }: { id: string }) {
  const look = LOOK[id];
  if (look === undefined) return null;
  return (
    <svg width="48" height="48" viewBox="0 0 48 48" aria-hidden="true">
      <rect x="1" y="1" width="46" height="46" rx="8" fill={look.fill} stroke="#222" strokeWidth="2" />
      <path d={look.shape} fill="#fff" />
    </svg>
  );
}

/** Reads the request aloud for children who cannot read yet; silent where the browser has no speech. */
function speak(text: string, lang: string): void {
  if (typeof window.speechSynthesis === "undefined" || typeof window.SpeechSynthesisUtterance === "undefined") return;
  const line = new window.SpeechSynthesisUtterance(text);
  line.lang = lang;
  line.rate = 0.85;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(line);
}

/** A block being dragged: from the tray (`from` undefined) or from a place on the child's shelf. */
interface Drag {
  block: string;
  from: number | undefined;
  dx: number;
  dy: number;
}

/** Copy the Shelf: tap a block then a place (or drag it there) until your shelf matches the model. */
export function CopyShelfGame({ scene, outcome, onAnswer }: SceneRendererProps<CopyShelfData>) {
  useGameStyles("w-copyshelf", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { cols, model, tray, places, words, skin, ui, ariaLabel } = scene;
  const [mine, setMine] = useState<string[]>(() => model.map(() => "."));
  const [held, setHeld] = useState<string | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const grid = { gridTemplateColumns: `repeat(${cols}, 56px)` };
  const nameOf = (id: string): string => tray.find((b) => b.id === id)?.name ?? words.empty;
  const say = (place: number, id: string): string => `${places[place] ?? ""}: ${nameOf(id)}`;

  /** Puts `block` in `to` (or off the shelf when `to` is undefined), taking it from `from` when it was moved. */
  const move = (block: string, from: number | undefined, to: number | undefined): void => {
    setMine((now) => now.map((v, i) => (i === to ? block : i === from ? "." : v)));
    announce(to === undefined ? say(from ?? 0, ".") : say(to, block));
  };

  const tap = (place: number): void => {
    if (locked) return;
    if (mine[place] !== ".") move(".", undefined, place);
    else if (held !== null) move(held, undefined, place);
    else announce(words.tray);
  };

  const grab = (block: string, from: number | undefined, start: ReactPointerEvent): void => {
    if (locked) return;
    const { clientX, clientY } = start;
    setDrag({ block, from, dx: 0, dy: 0 });
    const over = (e: PointerEvent): void => setDrag({ block, from, dx: e.clientX - clientX, dy: e.clientY - clientY });
    const end = (e: PointerEvent): void => {
      window.removeEventListener("pointermove", over);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      setDrag(null);
      // Anything shorter than 8px is a tap, left to the click handler.
      if (e.type === "pointercancel" || !(Math.hypot(e.clientX - clientX, e.clientY - clientY) >= 8)) return;
      const under = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-place]");
      const to = under ? Number(under.dataset["place"]) : undefined;
      // A tray block let go away from the shelf stays in the tray; a shelf block let go there comes off.
      if (to !== undefined || from !== undefined) move(block, from, to);
    };
    window.addEventListener("pointermove", over);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  };

  const dragged = (from: number | undefined, block: string) =>
    drag !== null && drag.from === from && drag.block === block && Math.hypot(drag.dx, drag.dy) >= 8
      ? { transform: `translate(${drag.dx}px, ${drag.dy}px)`, position: "relative" as const, zIndex: 5, pointerEvents: "none" as const }
      : undefined;

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-copyshelf">
      <button type="button" className="cs-hear" onClick={() => speak(ariaLabel ?? "", words.lang)}>
        <span aria-hidden="true">🔊 </span>
        {words.hear}
      </button>
      <div className="cs-row">
        <div className="cs-unit">
          <p className="cs-name">
            <span aria-hidden="true">🧸 </span>
            {words.model}
          </p>
          <div className="cs-shelf" style={grid} role="group" aria-label={words.model}>
            {model.map((v, i) => (
              <span key={i} className="cs-place" role="img" aria-label={say(i, v)} data-block={v}>
                <Block id={v} />
              </span>
            ))}
          </div>
        </div>
        <div className="cs-unit">
          <p className="cs-name">{words.yours}</p>
          <div className="cs-shelf" style={grid} role="group" aria-label={words.yours}>
            {mine.map((v, i) => (
              <button
                key={i}
                type="button"
                className="cs-place"
                data-place={i}
                aria-label={say(i, v)}
                disabled={locked}
                onClick={() => tap(i)}
                onPointerDown={v === "." ? undefined : (e) => grab(v, i, e)}
              >
                {v === "." ? (
                  <span className="cs-hole" />
                ) : (
                  <span className="cs-block" style={dragged(i, v)}>
                    <Block id={v} />
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="cs-tray" role="group" aria-label={words.tray}>
        {tray.map((b) => (
          <button
            key={b.id}
            type="button"
            className="cs-pick"
            aria-label={b.name}
            aria-pressed={held === b.id}
            disabled={locked}
            style={dragged(undefined, b.id)}
            onPointerDown={(e) => {
              setHeld(b.id);
              grab(b.id, undefined, e);
            }}
            onClick={() => {
              setHeld(b.id);
              announce(b.name);
            }}
          >
            <Block id={b.id} />
          </button>
        ))}
      </div>
      <p className="cs-off">{words.off}</p>
      <button type="button" className="fg-go" disabled={locked || mine.every((v) => v === ".")} onClick={() => send(shelves(mine, cols))}>
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}

/** The answer string: one letter per place, shelves joined by `/`. */
function shelves(cells: string[], cols: number): string {
  const out: string[] = [];
  for (let i = 0; i < cells.length; i += cols) out.push(cells.slice(i, i + cols).join(""));
  return out.join("/");
}
