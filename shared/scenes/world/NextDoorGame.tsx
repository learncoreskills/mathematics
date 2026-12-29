import { useRef, useState, type PointerEvent } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { NextDoorGame as NextDoorData } from "./types.js";

const CSS = `
.fg--w-nextdoor .nd-street{display:flex;justify-content:center;align-items:flex-end;gap:.2rem;width:min(96vw,460px);padding:.8rem .2rem;border-radius:20px;border-bottom:14px solid var(--c2);background:color-mix(in srgb,var(--c1) 16%,white)}
.fg--w-nextdoor .nd-step{display:grid;justify-items:center;align-self:center;color:var(--ink);font-weight:800;font-size:1.1rem;line-height:1.1}
.fg--w-nextdoor .nd-step small{font-size:.65rem}
.fg--w-nextdoor .nd-house{display:grid;justify-items:center;width:clamp(72px,23vw,108px);padding:0;border:0;background:none;color:var(--ink);font-weight:800}
.fg--w-nextdoor button.nd-house{cursor:pointer}
.fg--w-nextdoor .nd-roof{width:100%;height:36px;background:var(--c1);clip-path:polygon(50% 0,100% 100%,0 100%)}
.fg--w-nextdoor .nd-wall{display:grid;justify-items:center;align-content:center;gap:4px;width:88%;min-height:104px;background:#fff;border:4px solid var(--c1)}
.fg--w-nextdoor .nd-spot{display:grid;place-items:center;width:56px;height:52px;border-radius:10px;border:3px dashed var(--c1);font-size:1.7rem}
.fg--w-nextdoor .nd-set{border-style:solid;background:color-mix(in srgb,var(--c2) 40%,white)}
.fg--w-nextdoor .nd-ready .nd-spot:not(.nd-set){animation:nd-glow 1s ease-in-out infinite alternate}
.fg--w-nextdoor .nd-dots{display:grid;grid-template-columns:repeat(5,7px);gap:2px}
.fg--w-nextdoor .nd-dots i{width:7px;height:7px;border-radius:50%;background:var(--ink)}
.fg--w-nextdoor .nd-path{display:flex;flex-wrap:wrap;justify-content:center;gap:.6rem;width:min(96vw,460px);min-height:80px;padding:.6rem;border-radius:20px;border:4px dashed var(--c2)}
.fg--w-nextdoor .nd-plate{width:64px;height:60px;border-radius:12px;border:4px solid var(--c1);background:#fff;color:var(--ink);font-size:1.7rem;font-weight:800;cursor:grab;touch-action:none}
.fg--w-nextdoor .nd-plate[aria-pressed="true"]{background:color-mix(in srgb,var(--c2) 50%,white);transform:translateY(-6px)}
.fg--w-nextdoor .nd-plate:disabled{opacity:.5}
.fg--w-nextdoor .nd-how{margin:0;font-size:1.3rem}
@keyframes nd-glow{from{background:#fff}to{background:color-mix(in srgb,var(--c2) 40%,white)}}
@media (prefers-reduced-motion:reduce){.fg--w-nextdoor .nd-ready .nd-spot{animation:none}}
`;

/** Counted marks under the given number, in rows of five. */
function Dots({ n }: { n: number }) {
  return (
    <span className="nd-dots" aria-hidden="true">
      {Array.from({ length: n }, (_, i) => (
        <i key={i} />
      ))}
    </span>
  );
}

/** Neighbour Houses: drag (or tap, then tap) a number plate onto each empty house next to the numbered one. */
export function NextDoorGame({ scene, outcome, onAnswer }: SceneRendererProps<NextDoorData>) {
  useGameStyles("w-nextdoor", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { plates, given, shown, dots, words, skin, ui } = scene;
  /** The plate on each house, left to right; the numbered house never gets one. */
  const [on, setOn] = useState<(number | null)[]>([null, null, null]);
  const [held, setHeld] = useState<number | null>(null);
  /** The plate under the finger and where the finger started; the plate follows it. */
  const dragFrom = useRef<{ plate: number; x: number; y: number } | null>(null);
  const [drag, setDrag] = useState<{ plate: number; dx: number; dy: number } | null>(null);
  const empty = [0, 1, 2].filter((i) => i !== given);
  const full = empty.every((i) => on[i] !== null);
  const places = [words.left, words.middle, words.right];

  const put = (plate: number, house: number) => {
    const next = on.map((n) => (n === plate ? null : n));
    next[house] = plate;
    setOn(next);
    setHeld(null);
    announce(`${String(plate)}, ${places[house]!}`);
  };

  const tapHouse = (house: number) => {
    if (held !== null) put(held, house);
    // With empty hands, tapping a filled house takes its plate back.
    else if (on[house] !== null) setOn(on.map((n, i) => (i === house ? null : n)));
  };

  const release = (event: PointerEvent) => {
    const from = dragFrom.current;
    dragFrom.current = null;
    setDrag(null);
    if (from === null || locked) return;
    const house = document.elementFromPoint?.(event.clientX, event.clientY)?.closest<HTMLElement>("[data-nd-house]")?.dataset["ndHouse"];
    // Let go anywhere else (the plate itself included) and the click that follows treats it as a tap.
    if (house !== undefined) put(from.plate, Number(house));
  };

  const move = (event: PointerEvent) => {
    const from = dragFrom.current;
    if (from === null) return;
    const dx = event.clientX - from.x;
    const dy = event.clientY - from.y;
    if (Math.abs(dx) + Math.abs(dy) > 8) setDrag({ plate: from.plate, dx, dy });
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-nextdoor">
      <p className="nd-how" aria-hidden="true">
        👆 🔢 ➜ 🏠
      </p>
      <div className={`nd-street${held === null ? "" : " nd-ready"}`} role="group" aria-label={words.street}>
        {[0, 1, 2].map((i) => {
          const value = i === given ? shown : on[i];
          const inside = (
            <>
              <span className="nd-roof" aria-hidden="true" />
              <span className="nd-wall" aria-hidden="true">
                <span className={`nd-spot${value === null || value === undefined ? "" : " nd-set"}`}>{value ?? "?"}</span>
                {i === given && dots && <Dots n={shown} />}
              </span>
            </>
          );
          const name = `${words.house}, ${places[i]!}: ${value === null || value === undefined ? words.empty : String(value)}`;
          return [
            i > 0 && (
              <span key={`step${String(i)}`} className="nd-step">
                <span aria-hidden="true">+1 ➜</span>
                <small>{words.more}</small>
              </span>
            ),
            i === given ? (
              <span key={i} className="nd-house" role="img" aria-label={name}>
                {inside}
              </span>
            ) : (
              <button key={i} type="button" className="nd-house" data-nd-house={i} aria-label={name} disabled={locked} onClick={() => tapHouse(i)}>
                {inside}
              </button>
            ),
          ];
        })}
      </div>
      <div className="nd-path" role="group" aria-label={words.path}>
        {plates
          .filter((n) => !on.includes(n))
          .map((n) => (
            <button
              key={n}
              type="button"
              className="nd-plate"
              aria-label={`${words.plate} ${String(n)}`}
              aria-pressed={held === n}
              disabled={locked}
              // The dragged plate must not hide the house under the finger.
              style={drag?.plate === n ? { translate: `${String(drag.dx)}px ${String(drag.dy)}px`, pointerEvents: "none", position: "relative", zIndex: 2 } : undefined}
              onPointerDown={(event) => {
                dragFrom.current = { plate: n, x: event.clientX, y: event.clientY };
                event.currentTarget.setPointerCapture?.(event.pointerId);
              }}
              onPointerMove={move}
              onPointerUp={release}
              onPointerCancel={() => {
                dragFrom.current = null;
                setDrag(null);
              }}
              onClick={() => {
                setHeld(held === n ? null : n);
                announce(String(n));
              }}
            >
              {n}
            </button>
          ))}
      </div>
      <button type="button" className="fg-go" disabled={locked || !full} onClick={() => send(empty.map((i) => String(on[i])).join(">"))}>
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
