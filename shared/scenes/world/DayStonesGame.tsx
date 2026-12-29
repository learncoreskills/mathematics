import { useRef, useState, type PointerEvent } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { DayStonesGame as DayStonesData } from "./types.js";

const CSS = `
.fg--w-daystones .ds-how{margin:0;color:var(--ink);font-weight:800;text-align:center}
.fg--w-daystones .ds-path{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:.3rem;width:min(96vw,600px);padding:.6rem .3rem;border-radius:20px;background:linear-gradient(#f6e2b3,#e9c987)}
.fg--w-daystones .ds-step{display:flex;align-items:center;gap:.15rem}
.fg--w-daystones .ds-slot{display:flex}
.fg--w-daystones .ds-arrow{color:#6b4a1f;font-weight:900}
.fg--w-daystones .ds-end{font-size:2rem;min-width:2.4rem;text-align:center}
.fg--w-daystones .ds-stone{display:flex;align-items:center;justify-content:center;width:5.8rem;min-height:4.4rem;padding:.2rem;border:4px dashed #6b4a1f;border-radius:50%;background:#cdbfa6;color:var(--ink);font-weight:900;font-size:.85rem;cursor:pointer}
.fg--w-daystones .ds-stone[data-full="true"]{border-style:solid;background:#fff;touch-action:none}
.fg--w-daystones .ds-stone[data-given="true"]{border-color:var(--c1);background:color-mix(in srgb,var(--c2) 40%,white)}
.fg--w-daystones .ds-tray{display:flex;flex-wrap:wrap;justify-content:center;gap:.4rem;width:min(96vw,600px);min-height:4rem;padding:.4rem;border:3px dashed #9a6a2c;border-radius:16px}
.fg--w-daystones .ds-tile{min-width:6rem;min-height:52px;padding:.2rem .5rem;border:3px solid var(--c1);border-radius:14px;background:#fff;color:var(--ink);font-weight:900;font-size:1rem;cursor:grab;touch-action:none}
.fg--w-daystones .ds-tile[aria-pressed="true"]{background:color-mix(in srgb,var(--c2) 45%,white);outline:4px solid var(--c2)}
`;

/** Says a day aloud; silent where the browser has no speech. */
function speak(text: string, lang: string): void {
  if (typeof window.speechSynthesis === "undefined" || typeof window.SpeechSynthesisUtterance === "undefined") return;
  const line = new window.SpeechSynthesisUtterance(text);
  line.lang = lang;
  line.rate = 0.8;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(line);
}

const still = { transform: "", position: "", zIndex: "", pointerEvents: "" };

/** Day Stepping Stones: tap or drag each day onto a stone so the path runs through the week. */
export function DayStonesGame({ scene, outcome, onAnswer }: SceneRendererProps<DayStonesData>) {
  useGameStyles("w-daystones", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { path, tiles, words, skin, ui } = scene;
  const [placed, setPlaced] = useState<(string | null)[]>(() => path.map((s) => s.id || null));
  const [held, setHeld] = useState<string | null>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const dragged = useRef(false);
  const lang = words.lang;
  const nameOf = (id: string): string => (tiles.find((t) => t.id === id) ?? path.find((s) => s.id === id))?.name ?? "";

  /** Puts a day on stone `to`, or back in the pile (`null`). Two days on stones change places. */
  const move = (id: string, to: number | null): void => {
    const next = [...placed];
    const from = next.indexOf(id);
    if (from >= 0) next[from] = to === null ? null : (next[to] ?? null);
    if (to !== null) next[to] = id;
    setPlaced(next);
    setHeld(null);
    announce(`${words.moved} ${nameOf(id)}, ${to === null ? words.tray : `${words.stone} ${String(to + 1)}`}`);
  };

  const tapStone = (i: number): void => {
    if (locked) return;
    const there = placed[i];
    const fixed = path[i];
    if (fixed?.id) speak(fixed.name, lang);
    else if (held) move(held, i);
    else if (there) {
      speak(nameOf(there), lang);
      move(there, null);
    } else announce(words.how);
  };

  const down = (event: PointerEvent<HTMLButtonElement>): void => {
    if (locked) return;
    dragged.current = false;
    drag.current = { x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };
  const slide = (event: PointerEvent<HTMLButtonElement>): void => {
    if (!drag.current) return;
    const dx = event.clientX - drag.current.x;
    const dy = event.clientY - drag.current.y;
    if (!dragged.current && Math.hypot(dx, dy) < 10) return;
    dragged.current = true;
    Object.assign(event.currentTarget.style, { transform: `translate(${String(dx)}px,${String(dy)}px)`, position: "relative", zIndex: "5", pointerEvents: "none" });
  };
  const drop = (event: PointerEvent<HTMLButtonElement>, id: string): void => {
    if (!drag.current) return;
    drag.current = null;
    Object.assign(event.currentTarget.style, still);
    if (!dragged.current) return;
    const under = document.elementFromPoint?.(event.clientX, event.clientY)?.closest("[data-drop]")?.getAttribute("data-drop");
    if (under === "tray") move(id, null);
    else if (under !== undefined && under !== null && !path[Number(under)]?.id) move(id, Number(under));
  };
  const cancel = (event: PointerEvent<HTMLButtonElement>): void => {
    drag.current = null;
    Object.assign(event.currentTarget.style, still);
  };
  /** The click that ends a drag is not a tap (a keyboard click has detail 0 and always counts). */
  const tapped = (detail: number): boolean => {
    const endsDrag = dragged.current && detail !== 0;
    dragged.current = false;
    return !endsDrag;
  };
  const dragProps = (id: string) => ({
    onPointerDown: down,
    onPointerMove: slide,
    onPointerUp: (event: PointerEvent<HTMLButtonElement>) => drop(event, id),
    onPointerCancel: cancel,
  });

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-daystones">
      <p className="ds-how">
        {held ? words.then : words.how} {words.take}
      </p>
      <div className="ds-path">
        <span className="ds-end" role="img" aria-label={words.start}>
          {outcome === "correct" ? "👣" : scene.friend}
        </span>
        {placed.map((id, i) => {
          const given = Boolean(path[i]?.id);
          const label = `${words.stone} ${String(i + 1)}${id === null ? "" : `: ${nameOf(id)}`}`;
          return (
            <span key={i} className="ds-step">
              <span className="ds-arrow" aria-hidden="true">
                ➜
              </span>
              <span className="ds-slot" data-drop={i}>
                <button
                  type="button"
                  className="ds-stone"
                  data-full={id !== null}
                  data-given={given}
                  disabled={locked}
                  aria-label={label}
                  {...(id !== null && !given ? dragProps(id) : {})}
                  onClick={(event) => {
                    // only a stone that can be dragged has a drag-ending click to ignore
                    if (id === null || given || tapped(event.detail)) tapStone(i);
                  }}
                >
                  {id === null ? "" : nameOf(id)}
                </button>
              </span>
            </span>
          );
        })}
        <span className="ds-arrow" aria-hidden="true">
          ➜
        </span>
        <span className="ds-end" role="img" aria-label={words.end}>
          {outcome === "correct" ? `${scene.friend}${scene.goal}` : scene.goal}
        </span>
      </div>
      <div className="ds-tray" role="group" aria-label={words.tray} data-drop="tray">
        {tiles
          .filter((t) => !placed.includes(t.id))
          .map((t) => (
            <button
              key={t.id}
              type="button"
              className="ds-tile"
              disabled={locked}
              aria-label={t.name}
              aria-pressed={held === t.id}
              {...dragProps(t.id)}
              onClick={(event) => {
                if (!tapped(event.detail) || locked) return;
                setHeld(t.id);
                speak(t.name, lang);
                announce(t.name);
              }}
            >
              {t.name}
            </button>
          ))}
      </div>
      <button type="button" className="fg-go" disabled={locked || placed.includes(null)} onClick={() => send(placed.join(","))}>
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
