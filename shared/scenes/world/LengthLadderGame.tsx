import { useRef, useState, type PointerEvent } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { LengthLadderGame as LadderData, LengthLadderThing } from "./types.js";

const CSS = `
.fg--w-lengthladder .ll-box{width:min(94vw,560px);display:flex;flex-direction:column;gap:.5rem;padding:.6rem;border-radius:20px;background:#fff;border:4px solid var(--c1)}
.fg--w-lengthladder .ll-row{display:flex;align-items:center;gap:.4rem;min-height:64px}
.fg--w-lengthladder .ll-track{position:relative;flex:1;height:64px;border-radius:8px;background:color-mix(in srgb,var(--c1) 10%,white)}
.fg--w-lengthladder .ll-rung{border-left:10px solid #5d4037;border-bottom:6px solid #a1887f;border-radius:0 8px 8px 0}
.fg--w-lengthladder button.ll-slot{position:absolute;inset:0;width:100%;height:100%;border:0;background:transparent;cursor:pointer}
.fg--w-lengthladder button.ll-thing{position:absolute;top:4px;height:52px;display:flex;align-items:center;padding:0;border:0;background:transparent;cursor:grab;touch-action:none}
.fg--w-lengthladder button.ll-thing svg{display:block;width:100%;pointer-events:none}
.fg--w-lengthladder button.ll-thing[aria-pressed="true"]{outline:4px dashed var(--ink);outline-offset:1px;border-radius:6px}
.fg--w-lengthladder .ll-side{width:56px;min-height:48px;display:grid;place-items:center}
.fg--w-lengthladder .ll-push{width:56px;min-height:48px;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:900;font-size:1.3rem;cursor:pointer}
.fg--w-lengthladder .ll-end{margin:0;font-weight:800;color:var(--ink)}
.fg--w-lengthladder .ll-actions{display:flex;gap:.8rem;flex-wrap:wrap;justify-content:center}
.fg--w-lengthladder .ll-undo{min-height:48px;padding:.3rem 1.2rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
.fg--w-lengthladder button:disabled{opacity:.6;cursor:default}
`;

const LOOK: Record<LengthLadderThing["id"], { color: string; height: number }> = {
  ribbon: { color: "#d7263d", height: 9 },
  rope: { color: "#c98a00", height: 14 },
  oar: { color: "#8d5524", height: 20 },
  pipe: { color: "#1565c0", height: 27 },
  plank: { color: "#2e7d32", height: 35 },
  fish: { color: "#6a4c93", height: 44 },
};

/** A thing drawn from end to end: both ends are flat and reach the edges, so ends can be compared. */
function Thing({ id }: { id: LengthLadderThing["id"] }) {
  const { color, height } = LOOK[id];
  const h = height;
  return (
    <svg height={h} viewBox={`0 0 100 ${h}`} preserveAspectRatio="none" aria-hidden="true">
      {id === "fish" ? (
        <>
          <path d={`M0 0L16 ${h / 2}L0 ${h}Z`} fill={color} />
          <path d={`M10 ${h / 2}Q50 ${-h / 3} 100 ${h / 2}Q50 ${(4 * h) / 3} 10 ${h / 2}Z`} fill={color} />
          <circle cx="86" cy={h * 0.4} r="2.5" fill="#fff" />
        </>
      ) : id === "oar" ? (
        <>
          <rect y={h * 0.3} width="100" height={h * 0.4} fill={color} />
          <rect x="74" width="26" height={h} fill={color} />
        </>
      ) : (
        <rect width="100" height={h} fill={color} />
      )}
      {id === "rope" ? <path d={`M0 ${h / 2}H100`} stroke="#5d3f00" strokeWidth="3" strokeDasharray="4 3" /> : null}
      {id === "pipe" ? <rect y={h * 0.18} width="100" height={h * 0.18} fill="#90caf9" /> : null}
      {id === "plank" ? <path d={`M0 ${h / 3}H100M0 ${(2 * h) / 3}H100`} stroke="#14501a" strokeWidth="1.5" /> : null}
    </svg>
  );
}

interface Board {
  /** What stands on each rung, top first. */
  rungs: (string | null)[];
  /** The things already pushed against the wall. */
  walled: string[];
}

/** Ladder of Lengths: put three things on the rungs, against the wall, in order of length. */
export function LengthLadderGame({ scene, outcome, onAnswer }: SceneRendererProps<LadderData>) {
  useGameStyles("w-lengthladder", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { things, track, snap, words, skin, ui } = scene;
  const [board, setBoard] = useState<Board>({ rungs: things.map(() => null), walled: [] });
  const [past, setPast] = useState<Board[]>([]);
  const [held, setHeld] = useState<string>();
  const drag = useRef<{ id: string; x: number; y: number } | undefined>(undefined);
  const dragged = useRef(false);

  const byId = (id: string): LengthLadderThing => things.find((t) => t.id === id)!;
  const ready = board.rungs.every((id) => id !== null && board.walled.includes(id));
  const percent = (steps: number): string => `${(steps / track) * 100}%`;

  const commit = (next: Board): void => {
    setPast([...past, board]);
    setBoard(next);
    setHeld(undefined);
  };

  const place = (id: string, rung: number): void => {
    const from = board.rungs.indexOf(id);
    if (from === rung) {
      setHeld(undefined);
      return;
    }
    const other = board.rungs[rung] ?? null;
    const rungs = board.rungs.map((here, i) => (i === rung ? id : i === from ? other : here));
    // A thing that goes back to the pier lies loose again.
    const gone = from < 0 ? other : null;
    const walled = board.walled.filter((w) => w !== gone);
    commit({ rungs, walled: snap && !walled.includes(id) ? [...walled, id] : walled });
    announce(`${byId(id).name}, ${words.rung} ${rung + 1}`);
  };

  const push = (id: string): void => {
    commit({ ...board, walled: [...board.walled, id] });
    announce(`${byId(id).name}, ${words.wall}`);
  };

  const tap = (id: string): void => {
    if (dragged.current) {
      dragged.current = false;
      return;
    }
    const rung = board.rungs.indexOf(id);
    if (held !== undefined && held !== id && rung >= 0) place(held, rung);
    else setHeld(held === id ? undefined : id);
  };

  const down = (id: string) => (e: PointerEvent<HTMLButtonElement>) => {
    dragged.current = false;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    drag.current = { id, x: e.clientX, y: e.clientY };
  };
  // The dragged thing follows the finger; it goes back before the drop spot is looked up.
  const follow = (e: PointerEvent<HTMLButtonElement>): void => {
    const d = drag.current;
    if (d === undefined || locked) return;
    e.currentTarget.style.transform = `translate(${e.clientX - d.x}px, ${e.clientY - d.y}px)`;
    e.currentTarget.style.zIndex = "2";
  };
  const settle = (el: HTMLButtonElement): void => {
    el.style.transform = "";
    el.style.zIndex = "";
  };
  const drop = (e: PointerEvent<HTMLButtonElement>): void => {
    const d = drag.current;
    drag.current = undefined;
    settle(e.currentTarget);
    if (d === undefined || locked || Math.hypot(e.clientX - d.x, e.clientY - d.y) < 10) return;
    dragged.current = true;
    const rung = document.elementFromPoint?.(e.clientX, e.clientY)?.closest("[data-rung]")?.getAttribute("data-rung");
    if (rung !== null && rung !== undefined) place(d.id, Number(rung));
  };

  const thing = (t: LengthLadderThing, start: number) => (
    <button
      type="button"
      className="ll-thing"
      style={{ left: percent(start), width: percent(t.len) }}
      disabled={locked}
      aria-label={t.name}
      aria-pressed={held === t.id}
      onClick={() => tap(t.id)}
      onPointerDown={down(t.id)}
      onPointerMove={follow}
      onPointerUp={drop}
      onPointerCancel={(e) => {
        drag.current = undefined;
        settle(e.currentTarget);
      }}
    >
      <Thing id={t.id} />
    </button>
  );

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-lengthladder">
      <div className="ll-box" role="group" aria-label={words.ladder}>
        <p className="ll-end">
          {"⬆️ "}
          {words.top}
        </p>
        {board.rungs.map((id, i) => {
          const t = id === null ? undefined : byId(id);
          const walled = t !== undefined && board.walled.includes(t.id);
          return (
            <div key={i} className="ll-row">
              <div className="ll-track ll-rung" data-rung={i}>
                <button
                  type="button"
                  className="ll-slot"
                  disabled={locked || held === undefined}
                  aria-label={`${words.rung} ${i + 1}, ${t === undefined ? words.empty : t.name}`}
                  onClick={() => {
                    if (held !== undefined) place(held, i);
                  }}
                />
                {t === undefined ? null : thing(t, walled ? 0 : t.at)}
              </div>
              <div className="ll-side">
                {t !== undefined && !walled ? (
                  <button type="button" className="ll-push" disabled={locked} aria-label={`${words.push} ${t.name}`} onClick={() => push(t.id)}>
                    ⇤
                  </button>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
      <div className="ll-box" role="group" aria-label={words.pier}>
        <p className="ll-end">{words.loose}</p>
        {things.map((t) => (
          <div key={t.id} className="ll-row">
            <div className="ll-track">{board.rungs.includes(t.id) ? null : thing(t, t.at)}</div>
            <div className="ll-side" />
          </div>
        ))}
      </div>
      <div className="ll-actions">
        <button
          type="button"
          className="ll-undo"
          disabled={locked || past.length === 0}
          onClick={() => {
            setBoard(past[past.length - 1]!);
            setPast(past.slice(0, -1));
            setHeld(undefined);
          }}
        >
          {ui["undo"]}
        </button>
        <button type="button" className="fg-go" disabled={locked || !ready} onClick={() => send(board.rungs.join(","))}>
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
