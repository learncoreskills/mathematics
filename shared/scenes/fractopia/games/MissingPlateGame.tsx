import { useRef, useState, type CSSProperties, type PointerEvent } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { PLATE_MAX, type PlateLook } from "../../../fractopia-games/missingPlate.js";
import { GameShell, useGameStyles, useSubmit } from "./GameShell.js";
import type { MissingPlateGame as Data } from "./types.js";

const CSS = `
.fg--missing-plate .mp-table{display:grid;grid-template-columns:1fr 1fr;gap:.6rem;width:100%}
.fg--missing-plate .mp-seat{display:flex;flex-direction:column;align-items:center;gap:.25rem;min-width:0}
.fg--missing-plate .mp-friend{font-size:2.2rem;line-height:1}
.fg--missing-plate .mp-plate{position:relative;width:100%;max-width:240px;height:150px;border:6px solid #cfc6ee;border-radius:32px;background:#fbfaff;box-shadow:inset 0 0 0 4px #fff,0 4px 0 #ddd6f5;overflow:hidden;font-size:1.7rem;line-height:1}
.fg--missing-plate .mp-plate--new{border-color:var(--c1);border-style:dashed}
.fg--missing-plate .mp-spots{display:grid;grid-template-columns:repeat(5,minmax(0,34px));grid-auto-rows:40px;gap:3px;justify-content:center;align-content:center;height:100%;padding:0 4px}
.fg--missing-plate .mp-spot{display:flex;align-items:center;justify-content:center;border:2px dashed #d8d1f0;border-radius:10px;font-size:1.5rem}
.fg--missing-plate .mp-snack{position:absolute;animation:fg-pop .3s ease both}
.fg--missing-plate .mp-lid{display:flex;align-items:center;justify-content:center;width:100%;height:100%;background:radial-gradient(circle at 50% 40%,#f4f6fa,#aeb6c6);font-size:2.4rem}
.fg--missing-plate .mp-actions{display:flex;flex-wrap:wrap;gap:.8rem;justify-content:center;align-items:center}
.fg--missing-plate .mp-jar{display:inline-flex;align-items:center;justify-content:center;gap:.2rem;min-width:88px;min-height:64px;border:4px solid var(--c1);border-radius:20px;background:#fff;font-size:2rem;cursor:grab;touch-action:none;position:relative;z-index:5;user-select:none}
.fg--missing-plate .mp-jar:disabled{opacity:.45;cursor:default}
.fg--missing-plate .mp-say{margin:0;font-weight:800;font-size:1.2rem;text-align:center}
.fg--missing-plate .mp-btn{min-width:48px;min-height:48px;padding:.2rem .8rem;border:3px solid var(--ink);border-radius:999px;background:#fff;color:var(--ink);font:inherit;font-weight:800;cursor:pointer}
.fg--missing-plate .mp-btn:disabled{opacity:.45;cursor:default}
`;

/** A heaped snack's place: four across and three down, nudged so it looks dropped there. */
const heapStyle = (place: number): CSSProperties => ({
  left: `${5 + (place % 4) * 23 + ((place * 7) % 4)}%`,
  top: `${10 + Math.floor(place / 4) * 40 + ((place * 11) % 9)}px`,
  rotate: `${((place * 47) % 40) - 20}deg`,
});

function Snacks({ look, count, snack, places }: { look: PlateLook; count: number; snack: string; places: number[] }) {
  // Lined up in a ten-frame (tier 1, and the plate the child fills with the lid on), else heaped.
  if (look !== "heap") {
    return (
      <span className="mp-spots" aria-hidden="true">
        {Array.from({ length: PLATE_MAX }, (_, i) => (
          <span key={i} className="mp-spot">
            {i < count ? snack : ""}
          </span>
        ))}
      </span>
    );
  }
  return (
    <>
      {places.slice(0, count).map((place) => (
        <span key={place} className="mp-snack" style={heapStyle(place)} aria-hidden="true">
          {snack}
        </span>
      ))}
    </>
  );
}

/** The Missing Plate: give the second friend the other half of a known number of snacks (tap or drag from the jar). */
export function MissingPlateGame({ scene, outcome, onAnswer }: SceneRendererProps<Data>) {
  useGameStyles("missing-plate", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { skin, ui, total, snack, look, places } = scene;
  const [put, setPut] = useState(0);
  const [drag, setDrag] = useState<{ x: number; y: number; dx: number; dy: number } | null>(null);
  const dragged = useRef(false);
  const target = useRef<HTMLDivElement>(null);
  const lid = look === "lid";
  const half = total / 2;
  const covered = lid && outcome !== "correct";

  const add = () => {
    if (locked || put >= PLATE_MAX) return;
    setPut(put + 1);
    announce(ui["mpIn"] ?? "");
  };

  const takeBack = () => {
    if (locked || put === 0) return;
    setPut(put - 1);
    announce(ui["mpOut"] ?? "");
  };

  const up = (e: PointerEvent<HTMLButtonElement>) => {
    if (drag === null) return;
    setDrag(null);
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 10) return;
    // A drag is not also a tap.
    dragged.current = true;
    // The dragged snack ignores the pointer, so the plate under the finger is found.
    e.currentTarget.style.pointerEvents = "none";
    const under = document.elementFromPoint?.(e.clientX, e.clientY);
    e.currentTarget.style.pointerEvents = "";
    if (under != null && target.current?.contains(under)) add();
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="missing-plate">
      <div className="mp-table">
        <div className="mp-seat">
          <span className="mp-friend" aria-hidden="true">
            🐰
          </span>
          <div className="mp-plate" role="img" aria-label={covered ? ui["mpCovered"] : `${ui["mpFirst"]}: ${half}`}>
            {covered ? (
              <span className="mp-lid" aria-hidden="true">
                ❓
              </span>
            ) : (
              <Snacks look={look} count={half} snack={snack} places={places[0]} />
            )}
          </div>
        </div>
        <div className="mp-seat">
          <span className="mp-friend" aria-hidden="true">
            🦊
          </span>
          <div ref={target} className="mp-plate mp-plate--new" role="img" aria-label={`${ui["mpSecond"]}: ${put}`}>
            <Snacks look={look} count={put} snack={snack} places={places[1]} />
          </div>
        </div>
      </div>
      <div className="mp-actions">
        <button
          type="button"
          className="mp-jar"
          aria-label={ui["mpAdd"]}
          disabled={locked || put >= PLATE_MAX}
          style={drag !== null ? { transform: `translate(${drag.dx}px,${drag.dy}px)` } : undefined}
          onClick={() => {
            if (dragged.current) dragged.current = false;
            else add();
          }}
          onPointerDown={(e) => {
            dragged.current = false;
            e.currentTarget.setPointerCapture?.(e.pointerId);
            setDrag({ x: e.clientX, y: e.clientY, dx: 0, dy: 0 });
          }}
          onPointerMove={(e) => {
            if (drag !== null) setDrag({ ...drag, dx: e.clientX - drag.x, dy: e.clientY - drag.y });
          }}
          onPointerUp={up}
          onPointerCancel={() => setDrag(null)}
        >
          <span aria-hidden="true">{snack}</span>
          <span aria-hidden="true">+</span>
        </button>
        <button type="button" className="mp-btn" disabled={locked || put === 0} onClick={takeBack}>
          {ui["mpTakeBack"]}
        </button>
      </div>
      {outcome === "correct" && (
        <p className="mp-say">
          {ui["mpHalfOf"]} {total} {ui["mpIs"]} {half}.
        </p>
      )}
      <button type="button" className="fg-go" disabled={locked || put === 0} onClick={() => send(String(put))}>
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
