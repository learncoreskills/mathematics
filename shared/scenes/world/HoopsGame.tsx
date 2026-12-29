import { useRef, useState, type PointerEvent as ReactPointerEvent } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { judgeHoops, type HoopId, type HoopShape } from "../../world-games/hoops.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { HoopsGame as HoopsData } from "./types.js";

const CSS = `
.fg--w-hoops .hp-tray{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;min-height:76px;width:min(94vw,390px);margin:0 auto 8px;padding:6px;border-radius:18px;background:#f6dfa4;box-sizing:border-box}
.fg--w-hoops .hp-shape{width:58px;height:58px;padding:0;border:3px solid transparent;border-radius:14px;background:#fff;cursor:grab;touch-action:none;position:relative;pointer-events:auto}
.fg--w-hoops .hp-shape svg{display:block;width:100%;height:100%;pointer-events:none}
.fg--w-hoops .hp-shape[aria-pressed="true"]{border-color:var(--ink);box-shadow:0 0 0 3px #ffd166}
.fg--w-hoops .hp-shape:focus-visible,.fg--w-hoops .hp-drop:focus-visible{outline:3px solid var(--ink)}
.fg--w-hoops .hp-board{position:relative;display:grid;grid-template-columns:1fr 1fr;width:min(94vw,390px);min-height:250px;margin:0 auto;background:#cdeefa;border-radius:18px}
.fg--w-hoops .hp-board[data-overlap="true"]{grid-template-columns:1fr 1fr 1fr}
.fg--w-hoops .hp-rings{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.fg--w-hoops .hp-zone{position:relative;display:flex;flex-direction:column;min-width:0}
.fg--w-hoops .hp-drop{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:2px;padding:6px 2px;border:0;border-radius:18px;background:transparent;color:var(--ink);font:inherit;font-weight:800;font-size:15px;line-height:1.15;cursor:pointer}
.fg--w-hoops .hp-drop svg{width:34px;height:34px;flex:none}
.fg--w-hoops .hp-in{position:relative;display:flex;flex-wrap:wrap;justify-content:center;align-content:flex-start;gap:2px;margin-top:80px;padding:0 4px 12px;pointer-events:none}
.fg--w-hoops .hp-in .hp-shape{width:52px;height:52px;background:rgba(255,255,255,.85)}
.fg--w-hoops .hp-row{display:flex;justify-content:center;margin-top:8px}
`;

const PAINT = ["#ef4444", "#f59e0b", "#22c55e", "#8b5cf6", "#ec4899"];

/** A small picture of the hoop's rule, for children who cannot read it yet. */
function Sign({ id }: { id: HoopId }) {
  const tip = <path d="M6 30 L18 6 L30 30" fill="none" stroke="#17212b" strokeWidth={3} />;
  return (
    <svg viewBox="0 0 36 36" aria-hidden="true">
      {id === "curve" ? <path d="M5 28 C7 2 29 2 31 28" fill="none" stroke="#17212b" strokeWidth={3} /> : null}
      {id === "corner" || id === "none" ? tip : null}
      {id === "both" ? <path d="M7 30 L7 8 C24 8 30 18 30 30" fill="none" stroke="#17212b" strokeWidth={3} /> : null}
      {id === "corner" ? <circle cx={18} cy={6} r={4} fill="#ef4444" /> : null}
      {id === "both" ? <circle cx={7} cy={8} r={4} fill="#ef4444" /> : null}
      {id === "none" ? <path d="M4 4 L32 32" stroke="#ef4444" strokeWidth={4} /> : null}
    </svg>
  );
}

export function HoopsGame({ scene, outcome, onAnswer }: SceneRendererProps<HoopsData>) {
  useGameStyles("w-hoops", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { shapes, hoops, overlap, words, skin, ui } = scene;
  const [placed, setPlaced] = useState<Record<string, HoopId>>({});
  const [held, setHeld] = useState<string | undefined>(undefined);
  const [drag, setDrag] = useState<{ id: string; dx: number; dy: number } | undefined>(undefined);
  const start = useRef<{ id: string; x: number; y: number; moved: boolean } | undefined>(undefined);
  const dragged = useRef(false);

  const move = (id: string, hoop: HoopId | undefined): void => {
    if (locked) return;
    setPlaced((was) => {
      const next = { ...was };
      if (hoop === undefined) delete next[id];
      else next[id] = hoop;
      return next;
    });
    setHeld(undefined);
    announce(words.moved);
  };

  const down = (id: string, e: ReactPointerEvent<HTMLButtonElement>): void => {
    dragged.current = false;
    if (locked) return;
    start.current = { id, x: e.clientX, y: e.clientY, moved: false };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const along = (e: ReactPointerEvent): void => {
    const s = start.current;
    if (!s) return;
    const [dx, dy] = [e.clientX - s.x, e.clientY - s.y];
    if (!s.moved && Math.hypot(dx, dy) < 8) return;
    s.moved = true;
    setDrag({ id: s.id, dx, dy });
  };
  const up = (e: ReactPointerEvent): void => {
    const s = start.current;
    start.current = undefined;
    setDrag(undefined);
    if (!s?.moved) return;
    dragged.current = true;
    // The dragged shape is under the finger, so it must not answer the hit test itself.
    const self = e.currentTarget as HTMLElement;
    self.style.pointerEvents = "none";
    const hoop = document.elementFromPoint?.(e.clientX, e.clientY)?.closest<HTMLElement>("[data-hoop]")?.dataset["hoop"];
    self.style.pointerEvents = "";
    if (hoop !== undefined) move(s.id, hoop === "tray" ? undefined : (hoop as HoopId));
  };

  const shapeButton = (s: HoopShape, i: number) => (
    <button
      key={s.id}
      type="button"
      className="hp-shape"
      data-shape={s.id}
      aria-label={`${words.shape} ${i + 1}`}
      aria-pressed={held === s.id}
      disabled={locked}
      style={drag?.id === s.id ? { transform: `translate(${drag.dx}px,${drag.dy}px)`, zIndex: 5 } : undefined}
      onPointerDown={(e) => down(s.id, e)}
      onPointerMove={along}
      onPointerUp={up}
      onPointerCancel={() => {
        start.current = undefined;
        setDrag(undefined);
      }}
      onClick={(e) => {
        // A finished drag is followed by a click, which must not pick the shape up again (keyboard clicks have detail 0).
        if (dragged.current && e.detail !== 0) {
          dragged.current = false;
          return;
        }
        if (held === s.id) return setHeld(undefined);
        setHeld(s.id);
        announce(`${words.shape} ${i + 1} ${words.picked}`);
      }}
    >
      <svg viewBox="10 10 80 80" aria-hidden="true">
        <path d={s.path} fill={PAINT[s.colour]} stroke="#17212b" strokeWidth={2.5} strokeLinejoin="miter" />
      </svg>
    </button>
  );

  const inside = (hoop: HoopId | undefined) => shapes.map((s, i) => (placed[s.id] === hoop ? shapeButton(s, i) : null));
  const rings = overlap ? [100, 200] : [75, 225];

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-hoops">
      <div className="hp-tray" data-hoop="tray" role="group" aria-label={words.tray} onClick={(e) => e.target === e.currentTarget && held !== undefined && move(held, undefined)}>
        {inside(undefined)}
      </div>
      <div className="hp-board" data-overlap={overlap} role="group" aria-label={words.board}>
        <svg className="hp-rings" viewBox="0 0 300 200" preserveAspectRatio="none" aria-hidden="true">
          {rings.map((cx, i) => (
            <ellipse key={cx} cx={cx} cy={100} rx={overlap ? 97 : 72} ry={97} fill="none" stroke={i === 0 ? "#ef4444" : "#2563eb"} strokeWidth={4} />
          ))}
        </svg>
        {hoops.map((h) => (
          <div key={h.id} className="hp-zone" data-hoop={h.id}>
            <button type="button" className="hp-drop" aria-label={h.name} disabled={locked} onClick={() => held !== undefined && move(held, h.id)}>
              <Sign id={h.id} />
              <span>{h.name}</span>
            </button>
            <div className="hp-in">{inside(h.id)}</div>
          </div>
        ))}
      </div>
      <div className="hp-row">
        <button type="button" className="fg-go" disabled={locked || shapes.some((s) => placed[s.id] === undefined)} onClick={() => send(judgeHoops(shapes, placed, overlap))}>
          {words.done}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
