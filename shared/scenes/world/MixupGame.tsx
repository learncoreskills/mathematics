import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { CHRYSALIS_DRAWING, moveFrame } from "../../world-games/mixup.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { MixupGame as MixupData } from "./types.js";

const CSS = `
.fg--w-mixup .mx-tip{margin:0;font-weight:800;color:var(--ink);background:#fff;border-radius:999px;padding:.3rem 1rem;text-align:center}
.fg--w-mixup .mx-strip{list-style:none;margin:0;display:flex;flex-wrap:wrap;justify-content:center;gap:.4rem;width:min(94vw,540px);padding:.8rem .4rem;border-radius:12px;background:#2b2440;border-block:6px dashed var(--c2)}
.fg--w-mixup .mx-cell{display:flex;flex-direction:column;align-items:center;gap:.25rem;width:96px}
.fg--w-mixup .mx-frame{width:96px;min-height:104px;flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.2rem;padding:.3rem;border:4px solid var(--c1);border-radius:10px;background:#fff;color:var(--ink);font-size:.8rem;font-weight:800;line-height:1.15;cursor:pointer}
.fg--w-mixup .mx-pic{font-size:2.1rem;line-height:1.1;white-space:nowrap}
.fg--w-mixup .mx-frame[aria-pressed="true"]{background:#fff3b0;transform:translateY(-6px);box-shadow:0 8px 0 rgba(0,0,0,.35)}
.fg--w-mixup .mx-target{border-style:dashed}
.fg--w-mixup .mx-moved{background:#fff3b0;animation:fg-pop .3s ease}
.fg--w-mixup .mx-frame:disabled{cursor:default;opacity:1}
.fg--w-mixup .mx-word{color:#fff;font-size:.8rem;font-weight:800}
.fg--w-mixup .mx-actions{display:flex;gap:.8rem;flex-wrap:wrap;justify-content:center}
.fg--w-mixup .mx-undo{min-height:48px;padding:.3rem 1.2rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
`;

/** A green pod hanging by a thread from a leafy twig. */
function Chrysalis() {
  return (
    <svg width="48" height="52" viewBox="0 0 48 52" style={{ verticalAlign: "middle" }}>
      <path d="M2 7Q22 3 46 8" fill="none" stroke="#6b4a2b" strokeWidth="4" strokeLinecap="round" />
      <path d="M33 7Q40 12 45 21Q33 20 33 7Z" fill="#4caf50" stroke="#1f5e2a" strokeWidth="1.5" />
      <path d="M22 6V15" stroke="#3a2a18" strokeWidth="2.5" />
      <path d="M22 13C33 15 35 27 31 37C28 44 24 49 22 50C20 49 16 44 13 37C9 27 11 15 22 13Z" fill="#8bd346" stroke="#2f6b1f" strokeWidth="2.5" />
      <path d="M13 24Q22 28 31 24M13 33Q22 37 31 33M17 41Q22 43 27 41" fill="none" stroke="#2f6b1f" strokeWidth="1.8" />
      <circle cx="17" cy="20" r="1.6" fill="#ffd21f" />
      <circle cx="27" cy="20" r="1.6" fill="#ffd21f" />
    </svg>
  );
}

/** Spot the mix-up:tap the picture that is out of place, then the place it belongs. One move, then check. */
export function MixupGame({ scene, outcome, onAnswer }: SceneRendererProps<MixupData>) {
  useGameStyles("w-mixup", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [picked, setPicked] = useState<number | undefined>(undefined);
  const [move, setMove] = useState<{ from: number; to: number } | undefined>(undefined);
  const { frames, words, skin, ui } = scene;
  const strip = move === undefined ? frames : moveFrame(frames, move.from, move.to);
  const place = (i: number): string => (i === 0 ? words.first : i === strip.length - 1 ? words.last : words.next);

  const tap = (i: number): void => {
    if (picked === undefined) {
      setPicked(i);
      announce(`${strip[i]!.label}. ${words.place}`);
    } else if (picked === i) {
      setPicked(undefined);
    } else {
      setMove({ from: picked, to: i });
      setPicked(undefined);
      announce(`${strip[picked]!.label}: ${place(i)}`);
    }
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-mixup">
      <p className="mx-tip">{move !== undefined ? words.check : picked !== undefined ? words.place : words.pick}</p>
      <ol className="mx-strip" aria-label={words.strip}>
        {strip.map((frame, i) => {
          const target = picked !== undefined && picked !== i;
          return (
            <li key={frame.id} className="mx-cell">
              <button
                type="button"
                className={`mx-frame${target ? " mx-target" : ""}${move?.to === i ? " mx-moved" : ""}`}
                // one move only: Undo takes it back
                disabled={locked || move !== undefined}
                aria-pressed={picked === i}
                aria-label={target ? `${words.here} ${i + 1}: ${frame.label}` : frame.label}
                onClick={() => tap(i)}
              >
                <span className="mx-pic" aria-hidden="true">
                  {frame.pic === CHRYSALIS_DRAWING ? <Chrysalis /> : frame.pic}
                </span>
                <span aria-hidden="true">{frame.label}</span>
              </button>
              <span className="mx-word">{place(i)}</span>
            </li>
          );
        })}
      </ol>
      <div className="mx-actions">
        <button type="button" className="mx-undo" disabled={locked || move === undefined} onClick={() => setMove(undefined)}>
          {ui["undo"]}
        </button>
        <button type="button" className="fg-go" disabled={locked || move === undefined} onClick={() => send(strip.map((f) => f.id).join(","))}>
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
