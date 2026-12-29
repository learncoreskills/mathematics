import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { BallDropGame as BallDropData } from "./types.js";

const CSS = `
.fg--w-balldrop .bd-hear{min-height:52px;padding:.3rem 1.3rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;font-size:1.05rem;cursor:pointer}
.fg--w-balldrop .bd-tray{display:flex;justify-content:center;gap:1rem;min-height:72px;min-width:180px;padding:.3rem 1rem;border-radius:999px;background:color-mix(in srgb,var(--c2) 35%,white)}
.fg--w-balldrop .bd-ball{position:relative;width:64px;height:64px;padding:6px;border:3px solid transparent;border-radius:50%;background:transparent;cursor:grab;touch-action:none}
.fg--w-balldrop .bd-ball[aria-pressed="true"]{border-color:var(--ink);background:#fff}
.fg--w-balldrop .bd-room{display:flex;flex-wrap:wrap;justify-content:center;gap:.6rem;width:100%}
.fg--w-balldrop .bd-station{position:relative;width:224px;height:180px;border-radius:18px;border:3px solid color-mix(in srgb,var(--c1) 45%,white);background:linear-gradient(#f4f9ff 0 170px,#d9b98a 170px)}
.fg--w-balldrop .bd-station>svg{position:absolute;left:0;top:0;pointer-events:none}
.fg--w-balldrop .bd-front{z-index:2}
.fg--w-balldrop .bd-spot{position:absolute;z-index:1;width:56px;height:56px;padding:1px;display:grid;place-items:center;border:3px dashed color-mix(in srgb,var(--ink) 45%,transparent);border-radius:50%;background:rgba(255,255,255,.35);cursor:pointer}
.fg--w-balldrop .bd-spot[data-full="true"]{border-color:transparent;background:transparent}
.fg--w-balldrop .bd-spot:hover:not(:disabled){border-color:var(--c1)}
`;

/** Reads the request aloud for children who cannot read yet; silent where the browser has no speech. */
function speak(text: string, lang: string): void {
  if (typeof window.speechSynthesis === "undefined" || typeof window.SpeechSynthesisUtterance === "undefined") return;
  const line = new window.SpeechSynthesisUtterance(text);
  line.lang = lang;
  line.rate = 0.85;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(line);
}

/** Red ball with a band, blue ball with a star, so the two differ without colour. */
function Ball({ n }: { n: number }) {
  return (
    <svg width="46" height="46" viewBox="0 0 46 46" aria-hidden="true">
      <circle cx="23" cy="23" r="21" fill={n === 0 ? "#e03c31" : "#2563c9"} stroke="#222" strokeWidth="2" />
      {n === 0 ? (
        <path d="M3 19 Q23 31 43 19" fill="none" stroke="#fff" strokeWidth="6" />
      ) : (
        <path d="M23 10 L26.5 19 L36 19.5 L28.5 25.5 L31 35 L23 29.5 L15 35 L17.5 25.5 L10 19.5 L19.5 19 Z" fill="#fff" />
      )}
    </svg>
  );
}

type Rel = BallDropData["stations"][number]["spots"][number]["rel"];

/** Top-left corner of the 56px place for each word; the table top sits a little lower than the shelf. */
function corner(thing: string, rel: Rel): { left: number; top: number } {
  if (rel === "next") return { left: 150, top: 114 };
  if (rel === "under") return { left: 39, top: 114 };
  if (rel === "in") return { left: 39, top: 52 };
  return { left: 39, top: thing === "table" ? 46 : 42 };
}

const WOOD = "#9c6b3f";
const DARK = "#6e4726";

/** The part of the furniture behind the ball. */
function Back({ id }: { id: string }) {
  switch (id) {
    case "table":
      return (
        <g fill={WOOD}>
          <rect x="4" y="100" width="126" height="11" rx="3" />
          <rect x="10" y="110" width="10" height="60" />
          <rect x="114" y="110" width="10" height="60" />
        </g>
      );
    case "shelf":
      return (
        <g>
          <rect x="4" y="96" width="126" height="12" rx="3" fill="#5b8a5a" />
          <path d="M10 108 V134 L34 108 Z M124 108 V134 L100 108 Z" fill="#3f6b40" />
        </g>
      );
    case "crate":
      return <rect x="12" y="72" width="110" height="20" fill={DARK} />;
    default:
      return (
        <g>
          <ellipse cx="67" cy="84" rx="60" ry="11" fill="#7a5320" />
          <path d="M16 82 Q67 14 118 82" fill="none" stroke="#c8924a" strokeWidth="6" />
        </g>
      );
  }
}

/** The front wall of a holder and its legs, drawn over a ball that is inside it. */
function Front({ id }: { id: string }) {
  if (id === "crate")
    return (
      <g>
        <path d="M18 112 V170 M116 112 V170" stroke={DARK} strokeWidth="8" />
        <rect x="12" y="84" width="110" height="28" fill="#d8a35d" stroke={DARK} strokeWidth="3" />
        <path d="M12 98 H122 M28 84 V112 M106 84 V112" stroke={DARK} strokeWidth="3" />
      </g>
    );
  if (id === "basket")
    return (
      <g>
        <path d="M22 108 L14 170 M112 108 L120 170" stroke="#555" strokeWidth="6" />
        <path d="M7 84 Q67 104 127 84 L112 112 L22 112 Z" fill="#e0b060" stroke="#7a5320" strokeWidth="3" />
        <path d="M18 101 H116" stroke="#7a5320" strokeWidth="3" strokeDasharray="10 6" />
      </g>
    );
  return null;
}

/** Ball Drop: hear where the ball goes, then drag it there (or tap the place). Two balls and Go on the top tier. */
export function BallDropGame({ scene, outcome, onAnswer }: SceneRendererProps<BallDropData>) {
  useGameStyles("w-balldrop", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { stations, balls, words, skin, ui, ariaLabel } = scene;
  const [placed, setPlaced] = useState<(string | null)[]>(() => balls.map(() => null));
  const [active, setActive] = useState(0);
  const [drag, setDrag] = useState<{ ball: number; dx: number; dy: number } | null>(null);
  const room = useRef<HTMLDivElement>(null);
  const request = ariaLabel ?? "";

  useEffect(() => {
    speak(request, words.lang);
  }, [request, words.lang]);

  const put = (ball: number, spot: string, name: string): void => {
    if (locked) return;
    const next = placed.map((p, i) => (i === ball ? spot : p === spot ? null : p));
    setPlaced(next);
    announce(`${balls[ball] ?? ""}: ${name}`);
    const waiting = next.indexOf(null);
    setActive(waiting < 0 ? ball : waiting);
    if (balls.length === 1) send(spot);
  };

  const tap = (spot: string, name: string): void => {
    if (locked) return;
    const there = placed.indexOf(spot);
    if (there < 0) {
      put(active, spot, name);
      return;
    }
    // Tapping a ball that is already placed takes it back.
    setPlaced(placed.map((p, i) => (i === there ? null : p)));
    setActive(there);
    announce(balls[there] ?? "");
  };

  /** The place closest to where the finger let go, if it is close enough. */
  const spotAt = (x: number, y: number): HTMLElement | undefined => {
    let best: HTMLElement | undefined;
    let near = 52;
    for (const el of Array.from(room.current?.querySelectorAll<HTMLElement>("[data-spot]") ?? [])) {
      const box = el.getBoundingClientRect();
      const d = Math.hypot(x - box.left - box.width / 2, y - box.top - box.height / 2);
      if (d < near) {
        best = el;
        near = d;
      }
    }
    return best;
  };

  const grab = (ball: number, start: ReactPointerEvent): void => {
    if (locked) return;
    const { clientX, clientY } = start;
    setActive(ball);
    setDrag({ ball, dx: 0, dy: 0 });
    const move = (e: PointerEvent): void => setDrag({ ball, dx: e.clientX - clientX, dy: e.clientY - clientY });
    const end = (e: PointerEvent): void => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      setDrag(null);
      if (e.type === "pointercancel" || Math.hypot(e.clientX - clientX, e.clientY - clientY) < 8) return;
      const target = spotAt(e.clientX, e.clientY);
      if (target) put(ball, target.dataset["spot"] ?? "", target.dataset["name"] ?? "");
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-balldrop">
      <button type="button" className="bd-hear" onClick={() => speak(request, words.lang)}>
        <span aria-hidden="true">🔊 </span>
        {words.hear}
      </button>
      <div className="bd-tray" role="group" aria-label={words.tray}>
        {balls.map(
          (name, i) =>
            placed[i] === null && (
              <button
                key={name}
                type="button"
                className="bd-ball"
                aria-label={name}
                aria-pressed={active === i}
                disabled={locked}
                style={drag?.ball === i ? { transform: `translate(${drag.dx}px, ${drag.dy}px)`, zIndex: 5 } : undefined}
                onPointerDown={(e) => grab(i, e)}
                onClick={() => setActive(i)}
              >
                <Ball n={i} />
              </button>
            ),
        )}
      </div>
      <div ref={room} className="bd-room" role="group" aria-label={words.room}>
        {stations.map((s) => (
          <div key={s.id} className="bd-station">
            <svg width="224" height="180" viewBox="0 0 224 180" aria-hidden="true">
              <Back id={s.id} />
            </svg>
            {s.spots.map((spot) => {
              const ball = placed.indexOf(spot.id);
              return (
                <button
                  key={spot.id}
                  type="button"
                  className="bd-spot"
                  style={corner(s.id, spot.rel)}
                  data-spot={spot.id}
                  data-name={spot.name}
                  data-full={ball >= 0}
                  aria-label={ball >= 0 ? `${spot.name}: ${balls[ball] ?? ""}` : spot.name}
                  disabled={locked}
                  onClick={() => tap(spot.id, spot.name)}
                >
                  {ball >= 0 && <Ball n={ball} />}
                </button>
              );
            })}
            <svg className="bd-front" width="224" height="180" viewBox="0 0 224 180" aria-hidden="true">
              <Front id={s.id} />
            </svg>
          </div>
        ))}
      </div>
      {balls.length > 1 && (
        <button type="button" className="fg-go" disabled={locked || placed.includes(null)} onClick={() => send(placed.join("+"))}>
          {ui["go"]}
        </button>
      )}
      {region}
    </GameShell>
  );
}
