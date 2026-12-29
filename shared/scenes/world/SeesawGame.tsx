import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { SeesawGame as SeesawData, SeesawThing } from "./types.js";

const CSS = `
.fg--w-seesaw .ss-board{position:relative;width:min(94vw,520px);aspect-ratio:400/250;border-radius:20px;background:color-mix(in srgb,var(--c1) 12%,white);border:4px solid var(--c1)}
.fg--w-seesaw .ss-board>svg{position:absolute;inset:0;width:100%;height:100%}
.fg--w-seesaw .ss-beam{transform-origin:200px 170px;transition:transform .5s ease}
.fg--w-seesaw .ss-on{position:absolute;transform:translateX(-50%);padding:0;border:0;background:none;cursor:pointer;min-width:48px;min-height:48px;transition:bottom .5s ease}
.fg--w-seesaw .ss-on svg,.fg--w-seesaw .ss-thing svg{display:block;width:100%;height:auto}
.fg--w-seesaw .ss-quay{display:flex;gap:.8rem;justify-content:center;align-items:flex-end;flex-wrap:wrap;min-height:124px;width:min(94vw,520px);padding:.5rem;border-radius:16px;background:#fff;border:3px dashed var(--c2)}
.fg--w-seesaw .ss-thing{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:.2rem;min-width:96px;min-height:64px;padding:.3rem .5rem;border:3px solid var(--c1);border-radius:14px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
.fg--w-seesaw .ss-answers{display:flex;gap:.8rem;flex-wrap:wrap;justify-content:center}
.fg--w-seesaw .ss-answer{display:flex;align-items:center;gap:.5rem;min-height:60px;min-width:96px;padding:.3rem .9rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;font-size:1.1rem;cursor:pointer}
.fg--w-seesaw .ss-answer svg{width:36px;height:36px}
.fg--w-seesaw button:disabled{opacity:.6;cursor:default}
.fg--w-seesaw .ss-note{min-height:1.4em;margin:0;font-weight:800;color:var(--ink);text-align:center}
@media (prefers-reduced-motion:reduce){.fg--w-seesaw .ss-beam,.fg--w-seesaw .ss-on{transition:none}}
`;

/** Board units: pivot and half the length of the beam. */
const PIVOT_X = 200;
const PIVOT_Y = 170;
const HALF = 130;
/** Width of a parcel on the seesaw, as a percent of the board, by size. */
const WIDTH = { 1: 15, 2: 21, 3: 28 } as const;

/** A closed parcel: nothing on it shows what it weighs. */
function Parcel({ kind }: { kind: SeesawThing["id"] }) {
  return (
    <svg viewBox="0 0 60 50" aria-hidden="true">
      {kind === "redBox" ? (
        <>
          <rect x="3" y="6" width="54" height="44" rx="3" fill="#d7263d" stroke="#5c0f1a" strokeWidth="2" />
          <path d="M30 6V50" stroke="#f6d7a7" strokeWidth="9" />
        </>
      ) : kind === "blueSack" ? (
        <>
          <path d="M22 12 L18 3 L42 3 L38 12 C54 20 60 40 52 50 L8 50 C0 40 6 20 22 12Z" fill="#1565c0" stroke="#0a2f5c" strokeWidth="2" />
          <path d="M20 12H40" stroke="#f6d7a7" strokeWidth="4" />
        </>
      ) : kind === "greenBarrel" ? (
        <>
          <path d="M12 3H48C58 18 58 35 48 50H12C2 35 2 18 12 3Z" fill="#2e7d32" stroke="#0f3d13" strokeWidth="2" />
          <path d="M7 15H53M7 38H53" stroke="#cfd8dc" strokeWidth="4" />
        </>
      ) : (
        <>
          <path d="M3 22C3 2 57 2 57 22V50H3Z" fill="#f2b705" stroke="#6b4e00" strokeWidth="2" />
          <path d="M3 23H57" stroke="#6b4e00" strokeWidth="4" />
          <rect x="25" y="19" width="10" height="11" rx="2" fill="#6b4e00" />
        </>
      )}
    </svg>
  );
}

/** Seesaw Scales: put two parcels on the seesaw, read the tilt, then say which is heavier or lighter. */
export function SeesawGame({ scene, outcome, onAnswer }: SceneRendererProps<SeesawData>) {
  useGameStyles("w-seesaw", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { things, need, tilt, choices, words, skin, ui } = scene;
  // The parcel on the left and on the right seat of the seesaw.
  const [seats, setSeats] = useState<(string | undefined)[]>([undefined, undefined]);
  const [note, setNote] = useState("");

  const thing = (id: string | undefined): SeesawThing | undefined => things.find((t) => t.id === id);
  const weight = (id: string | undefined): number => thing(id)?.weight ?? 0;
  // Positive: the right side goes down (clockwise on screen).
  const lean = (pair: (string | undefined)[]): number => Math.sign(weight(pair[1]) - weight(pair[0])) * tilt;
  const angle = lean(seats);
  const describe = (pair: (string | undefined)[]): string => {
    const way = Math.sign(lean(pair));
    return pair
      .map((id, side) => {
        const t = thing(id);
        if (t === undefined) return "";
        const state = way === 0 ? words.level : (side === 1) === way > 0 ? words.down : words.up;
        return `${side === 0 ? words.left : words.right}: ${t.name}, ${state}.`;
      })
      .filter(Boolean)
      .join(" ");
  };

  const change = (next: (string | undefined)[]): void => {
    setSeats(next);
    setNote("");
    announce(describe(next));
  };
  const put = (id: string): void => {
    const free = seats.indexOf(undefined);
    if (free < 0) return;
    change(seats.map((s, i) => (i === free ? id : s)));
  };
  const take = (side: number): void => change(seats.map((s, i) => (i === side ? undefined : s)));

  const weighed = need.every((id) => seats.includes(id));
  const answer = (id: string): void => {
    if (!weighed) {
      setNote(words.first);
      announce(words.first);
      return;
    }
    send(id);
  };

  const rad = (angle * Math.PI) / 180;
  const seat = (side: number): { left: string; bottom: string; width: string } | undefined => {
    const t = thing(seats[side]);
    if (t === undefined) return undefined;
    const dir = side === 0 ? -1 : 1;
    const x = PIVOT_X + dir * HALF * Math.cos(rad);
    const y = PIVOT_Y + dir * HALF * Math.sin(rad) - 6;
    return { left: `${x / 4}%`, bottom: `${((250 - y) / 250) * 100}%`, width: `${WIDTH[t.size]}%` };
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-seesaw">
      <div className="ss-board" role="group" aria-label={`${words.seesaw}. ${describe(seats)}`}>
        <svg viewBox="0 0 400 250" aria-hidden="true">
          <path d="M200 172 L170 232 H230 Z" fill="var(--c2)" stroke="var(--ink)" strokeWidth="3" />
          <path d="M10 236H390" stroke="var(--ink)" strokeWidth="4" />
          <g className="ss-beam" style={{ transform: `rotate(${angle}deg)` }}>
            <rect x={PIVOT_X - HALF - 30} y={PIVOT_Y - 6} width={(HALF + 30) * 2} height="12" rx="6" fill="#a9713d" stroke="#4e2f12" strokeWidth="3" />
          </g>
          <circle cx={PIVOT_X} cy={PIVOT_Y} r="6" fill="var(--ink)" />
        </svg>
        {[0, 1].map((side) => {
          const t = thing(seats[side]);
          return t === undefined ? null : (
            <button key={t.id} type="button" className="ss-on" style={seat(side)} disabled={locked} aria-label={`${words.take} ${t.name}`} onClick={() => take(side)}>
              <Parcel kind={t.id} />
            </button>
          );
        })}
      </div>
      <div className="ss-quay" role="group" aria-label={words.quay}>
        {things
          .filter((t) => !seats.includes(t.id))
          .map((t) => (
            <button key={t.id} type="button" className="ss-thing" disabled={locked || !seats.includes(undefined)} aria-label={`${words.put} ${t.name}`} onClick={() => put(t.id)}>
              <span style={{ width: `${20 + t.size * 20}px` }}>
                <Parcel kind={t.id} />
              </span>
              {t.name}
            </button>
          ))}
      </div>
      <p className="ss-note" role="status">
        {note}
      </p>
      <div className="ss-answers" role="group" aria-label={words.answers}>
        {choices.map((c) => {
          const t = thing(c.id);
          return (
            <button key={c.id} type="button" className="ss-answer" disabled={locked} aria-label={c.label} onClick={() => answer(c.id)}>
              {t !== undefined ? <Parcel kind={t.id} /> : <span aria-hidden="true">{c.id === "heavier" ? "⬇️" : c.id === "lighter" ? "⬆️" : "🟰"}</span>}
              <span>{c.label}</span>
            </button>
          );
        })}
      </div>
      {region}
    </GameShell>
  );
}
