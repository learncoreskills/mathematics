import { useRef, useState, type PointerEvent } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { TornPageGame as TornPageData } from "./types.js";

const CSS = `
.fg--w-tornpage .tp-how{margin:0;color:var(--ink);font-weight:800;text-align:center}
.fg--w-tornpage .tp-scene{font-size:2rem;text-align:center}
.fg--w-tornpage .tp-strip{display:flex;flex-wrap:wrap;align-items:stretch;justify-content:center;gap:.4rem;width:min(96vw,600px);padding:.8rem .4rem;border-radius:20px;background:linear-gradient(#f6e2b3,#e9c987)}
.fg--w-tornpage .tp-slot{display:flex}
.fg--w-tornpage .tp-page{display:flex;align-items:center;justify-content:center;width:7rem;min-height:6.5rem;padding:.3rem;border:3px solid #6b4a1f;border-top:14px solid #c0392b;border-radius:10px;background:#fff;color:var(--ink);font-weight:900;font-size:1.05rem;cursor:pointer}
.fg--w-tornpage .tp-page[data-hole="true"]{border:4px dashed #6b4a1f;border-radius:4px 18px 6px 20px;background:#cdbfa6;font-size:2rem}
.fg--w-tornpage .tp-page[data-hole="true"][data-full="true"]{border-style:solid;background:#fff8e1;font-size:1.05rem;touch-action:none}
.fg--w-tornpage .tp-tray{display:flex;flex-wrap:wrap;justify-content:center;gap:.5rem;width:min(96vw,600px);min-height:4.4rem;padding:.5rem;border:3px dashed #9a6a2c;border-radius:16px}
.fg--w-tornpage .tp-scrap{min-width:6.5rem;min-height:56px;padding:.3rem .6rem;border:3px solid var(--c1);border-radius:3px 16px 5px 18px;background:#fff8e1;color:var(--ink);font-weight:900;font-size:1rem;cursor:grab;touch-action:none}
.fg--w-tornpage .tp-scrap[aria-pressed="true"]{background:color-mix(in srgb,var(--c2) 45%,white);outline:4px solid var(--c2)}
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

/** Torn Calendar Page: tap or drag a day scrap into each hole of the calendar; tap a filled hole to take it back. */
export function TornPageGame({ scene, outcome, onAnswer }: SceneRendererProps<TornPageData>) {
  useGameStyles("w-tornpage", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { pages, scraps, words, skin, ui } = scene;
  const holes = pages.flatMap((p, i) => (p.id ? [] : [i]));
  const [placed, setPlaced] = useState<(string | null)[]>(() => holes.map(() => null));
  const [held, setHeld] = useState<string | null>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const dragged = useRef(false);
  const lang = words.lang;
  const nameOf = (id: string): string => scraps.find((s) => s.id === id)?.name ?? "";

  /** Puts a scrap in hole `to`, or back in the pile (`null`). Two scraps in holes change places. */
  const move = (id: string, to: number | null): void => {
    const next = [...placed];
    const from = next.indexOf(id);
    if (from >= 0) next[from] = to === null ? null : (next[to] ?? null);
    if (to !== null) next[to] = id;
    setPlaced(next);
    setHeld(null);
    announce(`${words.moved} ${nameOf(id)}, ${to === null ? words.tray : `${words.hole} ${String(to + 1)}`}`);
  };

  const tapHole = (k: number): void => {
    if (locked) return;
    const there = placed[k];
    if (held) move(held, k);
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
    else if (under !== undefined && under !== null) move(id, Number(under));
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
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-tornpage">
      <p className="tp-how">
        {held ? words.then : words.how} {words.back}
      </p>
      <div className="tp-scene" aria-hidden="true">
        {outcome === "correct" ? "🐪🎉" : "🐪🌬️"}
      </div>
      <div className="tp-strip">
        {pages.map((page, i) => {
          if (page.id) {
            return (
              <button
                key={i}
                type="button"
                className="tp-page"
                disabled={locked}
                aria-label={`${words.page}: ${page.name}`}
                onClick={() => {
                  speak(page.name, lang);
                  announce(page.name);
                }}
              >
                {page.name}
              </button>
            );
          }
          const k = holes.indexOf(i);
          const id = placed[k] ?? null;
          return (
            <span key={i} className="tp-slot" data-drop={k}>
              <button
                type="button"
                className="tp-page"
                data-hole="true"
                data-full={id !== null}
                disabled={locked}
                aria-label={`${words.hole} ${String(k + 1)}${id === null ? "" : `: ${nameOf(id)}`}`}
                {...(id !== null ? dragProps(id) : {})}
                onClick={(event) => {
                  // only a filled hole can be dragged, so only it has a drag-ending click to ignore
                  if (id === null || tapped(event.detail)) tapHole(k);
                }}
              >
                {id === null ? "❓" : nameOf(id)}
              </button>
            </span>
          );
        })}
      </div>
      <div className="tp-tray" role="group" aria-label={words.tray} data-drop="tray">
        {scraps
          .filter((s) => !placed.includes(s.id))
          .map((s) => (
            <button
              key={s.id}
              type="button"
              className="tp-scrap"
              disabled={locked}
              aria-label={s.name}
              aria-pressed={held === s.id}
              {...dragProps(s.id)}
              onClick={(event) => {
                if (!tapped(event.detail) || locked) return;
                setHeld(s.id);
                speak(s.name, lang);
                announce(s.name);
              }}
            >
              {s.name}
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
