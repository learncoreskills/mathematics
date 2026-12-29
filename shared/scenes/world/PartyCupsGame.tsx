import { useRef, useState, type PointerEvent } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { PartyCupsGame as PartyData } from "./types.js";

const CSS = `
.fg--w-partycups .pt-room{position:relative;align-self:center;width:min(96vw,440px);aspect-ratio:1/.45}
.fg--w-partycups .pt-round{aspect-ratio:1/1}
.fg--w-partycups .pt-top{position:absolute;left:25%;top:25%;width:50%;height:50%;border-radius:50%;background:color-mix(in srgb,var(--c2) 45%,white);border:4px solid var(--c1)}
.fg--w-partycups .pt-guest{position:absolute;transform:translate(-50%,-50%);width:76px;min-height:88px;padding:.2rem;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.15rem;border:3px solid var(--c1);border-radius:16px;background:#fff;color:var(--ink);cursor:pointer}
.fg--w-partycups .pt-face{font-size:2rem;line-height:1.1}
.fg--w-partycups .pt-place{min-width:44px;height:32px;display:flex;align-items:center;justify-content:center;border:2px dashed var(--ink);border-radius:10px;font-size:1.4rem;line-height:1}
.fg--w-partycups .pt-tray{align-self:center;display:flex;flex-wrap:wrap;justify-content:center;gap:.4rem;width:min(96vw,440px);min-height:68px;padding:.4rem;border:4px solid var(--c1);border-radius:18px;background:#fff;color:var(--ink);font-weight:800}
.fg--w-partycups .pt-cup{width:52px;height:52px;padding:0;border:3px solid transparent;border-radius:14px;background:none;font-size:2rem;line-height:1;cursor:grab;touch-action:none}
.fg--w-partycups .pt-cup[aria-pressed="true"]{border-color:var(--ink);background:var(--c2)}
.fg--w-partycups .pt-row{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:.5rem}
.fg--w-partycups .pt-btn{min-width:56px;min-height:56px;padding:.3rem .8rem;border:4px solid var(--c1);border-radius:14px;background:#fff;color:var(--ink);font-size:1.1rem;font-weight:800;cursor:pointer}
.fg--w-partycups .pt-btn[aria-pressed="true"]{background:var(--c2);box-shadow:0 0 0 4px var(--ink)}
.fg--w-partycups button:disabled{cursor:default}
`;

/** Party Table: give one cup to each child (drag, or tap a cup then a child), then say if there is enough. */
export function PartyCupsGame({ scene, outcome, onAnswer }: SceneRendererProps<PartyData>) {
  useGameStyles("w-partycups", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { guests, cups, round, amounts, words, skin, ui } = scene;
  /** The child each cup from the tray was given to, in order. */
  const [given, setGiven] = useState<number[]>([]);
  const [holding, setHolding] = useState(false);
  const [asking, setAsking] = useState<"left" | "short" | undefined>(undefined);

  /** True once a drag has placed a cup, so the click that may follow it picks nothing up. */
  const dragged = useRef(false);

  const onTray = cups - given.length;
  const cupsOf = (i: number): number => (guests[i]!.has ? 1 : 0) + given.filter((g) => g === i).length;
  const describe = (count: number): string => (count === 0 ? words.noCup : count === 1 ? words.oneCup : words.twoCups);

  const give = (i: number): void => {
    if (locked || onTray === 0) return;
    setGiven([...given, i]);
    setHolding(false);
    setAsking(undefined);
    announce(`${words.child} ${String(i + 1)}: ${describe(cupsOf(i) + 1)}`);
  };

  /** A tap on a child: give the cup in hand, or with an empty hand take one back. */
  const tap = (i: number): void => {
    if (holding) {
      give(i);
      return;
    }
    const at = given.lastIndexOf(i);
    if (at < 0) return;
    setGiven(given.filter((_, k) => k !== at));
    setAsking(undefined);
    announce(`${words.child} ${String(i + 1)}: ${describe(cupsOf(i) - 1)}`);
  };

  const drop = (e: PointerEvent): void => {
    // jsdom has no elementFromPoint: there the tap path is used.
    if (typeof document.elementFromPoint !== "function") return;
    const seat = document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-seat]");
    if (!seat) return;
    dragged.current = true;
    give(Number(seat.getAttribute("data-seat")));
  };

  /** Keeps the pointer on the cup while it is dragged, so a mouse lets go like a finger does. */
  const grab = (e: PointerEvent<HTMLButtonElement>): void => {
    dragged.current = false;
    if (typeof e.currentTarget.setPointerCapture === "function") e.currentTarget.setPointerCapture(e.pointerId);
  };

  const judge = (answer: string): void => {
    const counts = guests.map((_, i) => cupsOf(i));
    if (counts.some((c) => c > 1)) send("double");
    else if (onTray > 0 && counts.some((c) => c === 0)) send("unmatched");
    else send(answer);
  };

  const verdict = (kind: "left" | "short"): void => {
    if (amounts.length === 0) judge(kind);
    else setAsking(kind);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-partycups">
      <div className={round ? "pt-room pt-round" : "pt-room"} role="group" aria-label={words.table}>
        {round && <div className="pt-top" aria-hidden="true" />}
        {guests.map((guest, i) => (
          <button
            key={`${String(guest.x)}-${String(guest.y)}`}
            type="button"
            className="pt-guest"
            data-seat={i}
            style={{ left: `${String(guest.x)}%`, top: `${String(guest.y)}%` }}
            aria-label={`${words.child} ${String(i + 1)}: ${describe(cupsOf(i))}`}
            disabled={locked}
            onClick={() => tap(i)}
          >
            <span className="pt-face" aria-hidden="true">
              {guest.face}
            </span>
            <span className="pt-place" aria-hidden="true">
              {"🥤".repeat(cupsOf(i))}
            </span>
          </button>
        ))}
      </div>
      <div className="pt-tray" role="group" aria-label={words.tray}>
        {onTray === 0 && <span>{words.empty}</span>}
        {Array.from({ length: onTray }, (_, k) => (
          <button
            key={k}
            type="button"
            className="pt-cup"
            aria-label={`${words.cup} ${String(k + 1)}`}
            aria-pressed={holding && k === 0}
            disabled={locked}
            onClick={(e) => {
              // A keyboard click has detail 0 and always picks the cup up.
              if (!dragged.current || e.detail === 0) setHolding(true);
            }}
            onPointerDown={grab}
            onPointerUp={drop}
          >
            <span aria-hidden="true">🥤</span>
          </button>
        ))}
      </div>
      <p className="pt-row">
        <strong>{words.ask}</strong>
      </p>
      <div className="pt-row">
        <button type="button" className="pt-btn" disabled={locked} onClick={() => judge("same")}>
          <span aria-hidden="true">👍 </span>
          {words.same}
        </button>
        <button type="button" className="pt-btn" disabled={locked} aria-pressed={asking === "left"} onClick={() => verdict("left")}>
          <span aria-hidden="true">🥤➕ </span>
          {words.left}
        </button>
        <button type="button" className="pt-btn" disabled={locked} aria-pressed={asking === "short"} onClick={() => verdict("short")}>
          <span aria-hidden="true">🧒❓ </span>
          {words.short}
        </button>
      </div>
      {asking !== undefined && (
        <div className="pt-row" role="group" aria-label={asking === "left" ? words.howLeft : words.howShort}>
          <strong>{asking === "left" ? words.howLeft : words.howShort}</strong>
          {amounts.map((m) => (
            <button key={m} type="button" className="pt-btn" disabled={locked} onClick={() => judge(`${asking}:${String(m)}`)}>
              {m}
            </button>
          ))}
        </div>
      )}
      {region}
    </GameShell>
  );
}
