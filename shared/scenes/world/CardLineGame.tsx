import { useRef, useState, type MouseEvent, type PointerEvent } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { CardLineGame as CardLineData } from "./types.js";

const CSS = `
.fg--w-cardline .cl-ends{display:flex;justify-content:space-between;width:min(94vw,480px);color:var(--ink);font-weight:800}
.fg--w-cardline .cl-creek{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;width:min(94vw,480px);padding:.7rem .3rem;border-radius:22px;background:#cfeefc;border:4px solid var(--c1)}
.fg--w-cardline .cl-stone{display:grid;place-items:center;width:58px;height:82px;padding:0;border-radius:18px;border:3px dashed #5b6b78;background:#d9d4c7;color:var(--ink);font-size:1.4rem;font-weight:800;cursor:pointer;touch-action:none}
.fg--w-cardline .cl-active{outline:4px solid var(--c2);outline-offset:1px}
.fg--w-cardline .cl-card{display:grid;place-items:center;align-content:center;gap:4px;width:52px;height:74px;box-sizing:border-box;border-radius:10px;border:3px solid var(--c1);background:#fff;color:var(--ink);font-size:1.7rem;font-weight:900;line-height:1;box-shadow:0 3px 0 rgba(0,0,0,.2)}
.fg--w-cardline .cl-made{border-style:dashed;background:#fff7c2}
.fg--w-cardline .cl-dots{display:grid;grid-template-columns:repeat(5,6px);grid-auto-rows:6px;gap:2px;min-height:14px}
.fg--w-cardline .cl-dot{border-radius:50%;background:var(--ink)}
.fg--w-cardline .cl-tray{display:flex;flex-wrap:wrap;justify-content:center;gap:.6rem;min-height:86px;width:min(94vw,480px)}
.fg--w-cardline .cl-pick{padding:0;border:0;background:none;cursor:grab;touch-action:none;border-radius:12px}
.fg--w-cardline .cl-on{outline:5px solid var(--c2);transform:translateY(-6px)}
.fg--w-cardline .cl-say{margin:0;color:var(--ink);font-weight:800;text-align:center}
.fg--w-cardline .cl-pad{display:grid;grid-template-columns:repeat(6,52px);justify-content:center;gap:.4rem}
.fg--w-cardline .cl-num{min-height:52px;border-radius:12px;border:3px dashed var(--c1);background:#fff7c2;color:var(--ink);font-size:1.3rem;font-weight:900;cursor:pointer}
`;

type Slot = { n: number; made: boolean } | null;

/** Creek Card Line: put the cards on the stones in counting order, leave the lost card's stone empty, then make it. */
export function CardLineGame({ scene, outcome, onAnswer }: SceneRendererProps<CardLineData>) {
  useGameStyles("w-cardline", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { stones, cards, dots, max, words, skin, ui } = scene;
  const [slots, setSlots] = useState<Slot[]>(() => Array.from({ length: stones }, () => null));
  const [picked, setPicked] = useState<number | null>(null);
  const [gap, setGap] = useState<number | null>(null);
  const [drag, setDrag] = useState<{ n: number; dx: number; dy: number } | null>(null);
  const press = useRef<{ n: number; x: number; y: number; moved: boolean } | null>(null);
  const dragged = useRef(false);

  const tray = cards.filter((c) => !slots.some((s) => s !== null && !s.made && s.n === c));
  const empty = slots.flatMap((s, i) => (s === null ? [i] : []));
  const making = tray.length === 0 && empty.length > 0;
  const active = making ? (gap !== null && slots[gap] === null ? gap : empty[0]!) : null;

  const place = (n: number, i: number) => {
    setSlots((old) => old.map((s, k) => (k === i ? { n, made: false } : s !== null && !s.made && s.n === n ? null : s)));
    setPicked(null);
    announce(`${words.stone} ${String(i + 1)}: ${words.card} ${String(n)}`);
  };
  const clear = (i: number) => {
    setSlots((old) => old.map((s, k) => (k === i ? null : s)));
    setGap(i);
  };

  // Dragging is an extra way to do what two taps do: a press that moves carries the card to where it is let go.
  const handlers = (n: number) => ({
    onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
      dragged.current = false;
      if (locked) return;
      press.current = { n, x: e.clientX, y: e.clientY, moved: false };
      e.currentTarget.setPointerCapture?.(e.pointerId);
    },
    onPointerMove: (e: PointerEvent<HTMLButtonElement>) => {
      const p = press.current;
      if (p === null) return;
      const dx = e.clientX - p.x;
      const dy = e.clientY - p.y;
      if (!p.moved && Math.hypot(dx, dy) < 10) return;
      p.moved = true;
      setDrag({ n: p.n, dx, dy });
    },
    onPointerUp: (e: PointerEvent<HTMLButtonElement>) => {
      const p = press.current;
      press.current = null;
      setDrag(null);
      if (p === null || !p.moved) return;
      dragged.current = true;
      for (const el of document.elementsFromPoint?.(e.clientX, e.clientY) ?? []) {
        // The carried card is itself under the finger: look past it.
        if (e.currentTarget.contains(el)) continue;
        const stone = el.closest("[data-stone]");
        const i = stone === null ? undefined : Number(stone.getAttribute("data-stone"));
        if (i !== undefined) {
          place(p.n, i);
          return;
        }
        if (el.closest("[data-tray]") !== null) {
          setSlots((old) => old.map((s) => (s !== null && !s.made && s.n === p.n ? null : s)));
          return;
        }
      }
    },
    onPointerCancel: () => {
      press.current = null;
      setDrag(null);
    },
  });
  // The click a browser sends after a drag is not a tap (a keyboard click has detail 0 and always counts).
  const wasDrag = (e: MouseEvent) => dragged.current && e.detail !== 0;

  const face = (n: number, made: boolean) => (
    <span
      className={`cl-card${made ? " cl-made" : ""}`}
      style={drag?.n === n && !made ? { transform: `translate(${String(drag.dx)}px,${String(drag.dy)}px)`, position: "relative", zIndex: 5 } : undefined}
    >
      {n}
      {dots && !made && (
        <span className="cl-dots" aria-hidden="true">
          {Array.from({ length: n }, (_, k) => (
            <span key={k} className="cl-dot" />
          ))}
        </span>
      )}
    </span>
  );

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-cardline">
      <div className="cl-ends" aria-hidden="true">
        <span>{words.small} ➜</span>
        <span>➜ {words.big}</span>
      </div>
      <div className="cl-creek" role="group" aria-label={words.line} onPointerDownCapture={() => (dragged.current = false)}>
        {slots.map((slot, i) => (
          <button
            key={i}
            type="button"
            data-stone={i}
            className={`cl-stone${active === i ? " cl-active" : ""}`}
            aria-label={slot === null ? `${words.stone} ${String(i + 1)}` : `${words.stone} ${String(i + 1)}: ${words.card} ${String(slot.n)}`}
            disabled={locked}
            {...(slot !== null && !slot.made ? handlers(slot.n) : {})}
            onClick={(e) => {
              if (wasDrag(e)) return;
              if (picked !== null) place(picked, i);
              else if (slot !== null) {
                clear(i);
                if (!slot.made) setPicked(slot.n);
              } else setGap(i);
            }}
          >
            {slot === null ? "" : face(slot.n, slot.made)}
          </button>
        ))}
      </div>
      <div className="cl-tray" role="group" aria-label={words.waiting} data-tray="" onPointerDownCapture={() => (dragged.current = false)}>
        {tray.map((n) => (
          <button
            key={n}
            type="button"
            className={`cl-pick${picked === n ? " cl-on" : ""}`}
            aria-label={`${words.card} ${String(n)}`}
            aria-pressed={picked === n}
            disabled={locked}
            {...handlers(n)}
            onClick={(e) => {
              if (wasDrag(e)) return;
              setPicked(picked === n ? null : n);
              if (picked !== n) announce(words.picked);
            }}
          >
            {face(n, false)}
          </button>
        ))}
      </div>
      {making && (
        <>
          <p className="cl-say">✏️ {words.making}</p>
          <div className="cl-pad" role="group" aria-label={words.making}>
            {Array.from({ length: max + 1 }, (_, n) => (
              <button
                key={n}
                type="button"
                className="cl-num"
                aria-label={`${words.make} ${String(n)}`}
                disabled={locked}
                onClick={() => {
                  const i = active!;
                  setSlots((old) => old.map((s, k) => (k === i ? { n, made: true } : s)));
                  setPicked(null);
                  setGap(null);
                  announce(`${words.stone} ${String(i + 1)}: ${words.card} ${String(n)}`);
                }}
              >
                {n}
              </button>
            ))}
          </div>
        </>
      )}
      <button
        type="button"
        className="fg-go"
        disabled={locked || empty.length > 0}
        onClick={() => send(slots.map((s) => String(s!.n)).join("-"))}
      >
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
