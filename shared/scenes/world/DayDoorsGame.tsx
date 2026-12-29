import { useRef, useState, type PointerEvent } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { DayDoorsGame as DayDoorsData } from "./types.js";

const CSS = `
.fg--w-daydoors .dd-how{margin:0;color:var(--ink);font-weight:800}
.fg--w-daydoors .dd-say{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:.5rem;width:min(96vw,560px);min-height:4.4rem;padding:.4rem .7rem;border:3px solid var(--c1);border-radius:18px;background:#fff;color:var(--ink);font-weight:800;font-size:1.05rem}
.fg--w-daydoors .dd-say p{margin:0}
.fg--w-daydoors .dd-hear{min-width:48px;min-height:48px;border:3px solid var(--c1);border-radius:50%;background:#fff;font-size:1.4rem;cursor:pointer}
.fg--w-daydoors .dd-doors{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.35rem;width:min(96vw,560px)}
.fg--w-daydoors .dd-door{display:flex;flex-direction:column;gap:.3rem;padding:.3rem;border:4px solid #9a6a2c;border-radius:60px 60px 10px 10px;background:#f3d9a4}
.fg--w-daydoors .dd-open{display:flex;flex-direction:column;align-items:center;gap:.15rem;min-height:88px;padding:.3rem .1rem;border:3px solid var(--c1);border-radius:50px 50px 8px 8px;background:#fff;color:var(--ink);font-weight:900;font-size:1rem;cursor:pointer}
.fg--w-daydoors .dd-open svg{width:100%;max-width:110px;height:auto}
.fg--w-daydoors .dd-door[data-ready="true"] .dd-open{outline:4px dashed var(--c1);outline-offset:2px}
.fg--w-daydoors .dd-in,.fg--w-daydoors .dd-tray{display:flex;flex-wrap:wrap;justify-content:center;align-content:flex-start;gap:.3rem;min-height:5.2rem}
.fg--w-daydoors .dd-tray{width:min(96vw,560px);padding:.4rem;border:3px dashed #9a6a2c;border-radius:16px}
.fg--w-daydoors .dd-card{display:flex;flex-direction:column;align-items:center;justify-content:center;width:5.6rem;max-width:100%;min-height:5rem;padding:.2rem;border:3px solid var(--c1);border-radius:14px;background:#fff;color:var(--ink);font-weight:800;font-size:.8rem;line-height:1.15;cursor:grab;touch-action:none}
.fg--w-daydoors .dd-card[aria-pressed="true"]{background:color-mix(in srgb,var(--c2) 45%,white);outline:4px solid var(--c2)}
.fg--w-daydoors .dd-pic{font-size:2.2rem;line-height:1.15}
`;

type Door = DayDoorsData["doors"][number]["id"];
type Card = DayDoorsData["cards"][number];

/** The arch of one door: an arrow back, a "you are here" dot, or an arrow ahead. */
function Arch({ door }: { door: Door }) {
  return (
    <svg viewBox="0 0 100 50" aria-hidden="true" data-door-art={door}>
      <path d="M2 40h96" stroke="#9a6a2c" strokeWidth="4" strokeLinecap="round" />
      {door === "today" && (
        <g>
          <circle cx="50" cy="22" r="13" fill="#ffb000" />
          <circle cx="50" cy="40" r="7" fill="#c0392b" />
        </g>
      )}
      {door !== "today" && (
        <path d={door === "yesterday" ? "M80 22H24M38 9L22 22l16 13" : "M20 22h56M62 9l16 13-16 13"} stroke="#5b3b8c" strokeWidth="7" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      )}
    </svg>
  );
}

/** Reads a sentence aloud; silent where the browser has no speech (the words are on screen too). */
function speak(text: string, lang: string): void {
  if (typeof window.speechSynthesis === "undefined" || typeof window.SpeechSynthesisUtterance === "undefined") return;
  const line = new window.SpeechSynthesisUtterance(text);
  line.lang = lang;
  line.rate = 0.8;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(line);
}

/** Three Day Doors: tap a picture to hear its sentence, then drag it (or tap a door) to put it through. */
export function DayDoorsGame({ scene, outcome, onAnswer }: SceneRendererProps<DayDoorsData>) {
  useGameStyles("w-daydoors", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { cards, doors, words, skin, ui } = scene;
  const [placed, setPlaced] = useState<Record<string, Door>>({});
  const [held, setHeld] = useState<string | null>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const dragged = useRef(false);
  const current = cards.find((c) => c.id === held);

  const hear = (card: Card): void => {
    const sentence = card.lines.join(" ");
    speak(sentence, words.lang);
    announce(sentence);
  };
  const pickUp = (card: Card): void => {
    if (locked) return;
    setHeld(card.id);
    hear(card);
  };
  const move = (card: Card, door: Door | null): void => {
    const next = { ...placed };
    if (door === null) delete next[card.id];
    else next[card.id] = door;
    setPlaced(next);
    setHeld(null);
    announce(`${words.moved} ${card.name}, ${doors.find((d) => d.id === door)?.name ?? words.tray}`);
  };
  const enter = (door: DayDoorsData["doors"][number]): void => {
    if (locked) return;
    if (current) move(current, door.id);
    else {
      speak(door.name, words.lang);
      announce(words.how);
    }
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
  const drop = (event: PointerEvent<HTMLButtonElement>, card: Card): void => {
    if (!drag.current) return;
    drag.current = null;
    Object.assign(event.currentTarget.style, { transform: "", position: "", zIndex: "", pointerEvents: "" });
    if (!dragged.current) return;
    const under = document.elementFromPoint?.(event.clientX, event.clientY)?.closest("[data-drop]")?.getAttribute("data-drop");
    const door = doors.find((d) => d.id === under)?.id;
    if (door) move(card, door);
    else if (under === "tray") move(card, null);
  };

  const face = (card: Card) => (
    <button
      key={card.id}
      type="button"
      className="dd-card"
      disabled={locked}
      aria-label={card.name}
      aria-pressed={held === card.id}
      onPointerDown={down}
      onPointerMove={slide}
      onPointerUp={(event) => drop(event, card)}
      onPointerCancel={(event) => {
        drag.current = null;
        Object.assign(event.currentTarget.style, { transform: "", position: "", zIndex: "", pointerEvents: "" });
      }}
      onClick={(event) => {
        // the click that ends a drag is not a tap (a keyboard click has detail 0 and always counts)
        const endsDrag = dragged.current && event.detail !== 0;
        dragged.current = false;
        if (!endsDrag) pickUp(card);
      }}
    >
      <span className="dd-pic" aria-hidden="true">
        {card.pic}
      </span>
      <span>{card.name}</span>
    </button>
  );

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-daydoors">
      <p className="dd-how">{current ? words.then : words.how}</p>
      <div className="dd-say">
        {current && (
          <>
            <button type="button" className="dd-hear" aria-label={words.hear} onClick={() => hear(current)}>
              🔊
            </button>
            <p>
              <span aria-hidden="true">{current.pic} </span>
              {current.lines.join(" ")}
            </p>
          </>
        )}
      </div>
      <div className="dd-doors">
        {doors.map((door) => (
          <div key={door.id} className="dd-door" role="group" aria-label={`${words.door} ${door.name}`} data-drop={door.id} data-ready={current !== undefined}>
            <button type="button" className="dd-open" disabled={locked} aria-label={door.name} onClick={() => enter(door)}>
              <Arch door={door.id} />
              <span>{door.name}</span>
            </button>
            <div className="dd-in">{cards.filter((c) => placed[c.id] === door.id).map(face)}</div>
          </div>
        ))}
      </div>
      <div className="dd-tray" role="group" aria-label={words.tray} data-drop="tray">
        {cards.filter((c) => placed[c.id] === undefined).map(face)}
        {current && placed[current.id] !== undefined && (
          <button type="button" className="dd-card" disabled={locked} onClick={() => move(current, null)}>
            {words.tray}
          </button>
        )}
      </div>
      <button type="button" className="fg-go" disabled={locked || cards.some((c) => placed[c.id] === undefined)} onClick={() => send(cards.map((c) => `${c.id}=${placed[c.id]!}`).join(","))}>
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
