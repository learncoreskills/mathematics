import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { DiceJumpGame as DiceJumpData } from "./types.js";

const CSS = `
.fg--w-dicejump .dj-sum{display:flex;align-items:center;justify-content:center;gap:.7rem;font-size:2rem;font-weight:900;color:var(--ink)}
.fg--w-dicejump .dj-plate{min-width:92px;height:72px;display:grid;place-items:center;border-radius:14px;border:5px solid var(--c1);background:var(--c2);font-size:2.4rem}
.fg--w-dicejump .dj-die{width:80px;height:80px;border-radius:18px;border:4px solid var(--c1);background:#fff;display:grid;place-items:center;box-shadow:0 5px 0 rgba(0,0,0,.22);animation:fg-pop .4s ease}
.fg--w-dicejump .dj-pips{display:grid;grid-template-columns:repeat(3,15px);gap:6px}
.fg--w-dicejump .dj-pips i{width:15px;height:15px;border-radius:50%;background:var(--ink)}
.fg--w-dicejump .dj-road{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:.25rem;width:min(94vw,520px);min-height:84px;padding:.5rem;border-radius:20px;background:#fff;border:4px solid var(--c1);border-bottom-width:12px}
.fg--w-dicejump .dj-flag{min-width:56px;min-height:48px;display:grid;place-items:center;border-radius:12px;background:var(--c2);color:var(--ink);font-weight:900;font-size:1.4rem}
.fg--w-dicejump .dj-mark{width:22px;text-align:center;color:var(--c1);font-weight:900;font-size:1.3rem}
.fg--w-dicejump .dj-fog{font-size:1.6rem;opacity:.6}
.fg--w-dicejump .dj-car{display:inline-block;font-size:2.4rem;animation:dj-jump .35s ease}
.fg--w-dicejump .dj-car span{display:inline-block;transform:scaleX(-1)}
@keyframes dj-jump{50%{transform:translateY(-22px)}}
@media (prefers-reduced-motion:reduce){.fg--w-dicejump .dj-car,.fg--w-dicejump .dj-die{animation:none}}
.fg--w-dicejump .dj-row{display:flex;gap:.8rem;flex-wrap:wrap;justify-content:center}
.fg--w-dicejump .dj-btn{min-height:52px;padding:.3rem 1.2rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;font-size:1.05rem;cursor:pointer}
.fg--w-dicejump .dj-pad{display:grid;grid-template-columns:repeat(7,48px);gap:.3rem;justify-content:center}
.fg--w-dicejump .dj-num{width:48px;height:48px;border-radius:12px;border:3px solid var(--c1);background:#fff;color:var(--ink);font-weight:900;font-size:1.15rem;cursor:pointer}
.fg--w-dicejump .dj-num[aria-pressed="true"]{background:var(--c2)}
.fg--w-dicejump button:disabled:not([aria-pressed="true"]){opacity:.5}
`;

const PIPS: Record<number, number[]> = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
const MAX_HOPS = 10;

/** Turbo Dice Jump: the car waits at the sign's number; hop once for each die dot, then tap where it landed. */
export function DiceJumpGame({ scene, outcome, onAnswer }: SceneRendererProps<DiceJumpData>) {
  useGameStyles("w-dicejump", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [dir, setDir] = useState<"on" | "back">("on");
  const [hops, setHops] = useState(0);
  const [land, setLand] = useState<number | null>(null);
  const { start, die, dieFirst, sign, marks, words, skin, ui } = scene;
  const moved = hops > 0;

  const hop = (d: "on" | "back"): void => {
    setDir(d);
    setHops(hops + 1);
    announce(d === "on" ? words.on : words.back);
  };

  const plate = (
    <span className="dj-plate" role="img" aria-label={`${words.plate} ${start}`}>
      {start}
    </span>
  );
  const face = (
    <span className="dj-die" role="img" aria-label={`${words.die} ${die}`}>
      <span className="dj-pips" aria-hidden="true">
        {Array.from({ length: 9 }, (_, cell) => (
          <i key={cell} style={{ visibility: PIPS[die]?.includes(cell) ? "visible" : "hidden" }} />
        ))}
      </span>
    </span>
  );
  const car = (
    <span key="car" aria-hidden="true">
      <span key={hops} className="dj-car">
        <span>🏎️</span>
      </span>
    </span>
  );
  // The road shows no number but the start; the oldest tier keeps no hop marks either.
  const trail = !moved ? null : marks ? (
    Array.from({ length: hops }, (_, i) => (
      <span key={`m${i}`} className="dj-mark" aria-hidden="true">
        {dir === "on" ? "›" : "‹"}
      </span>
    ))
  ) : (
    <span key="fog" className="dj-fog" aria-hidden="true">
      🌫️
    </span>
  );
  const flag = (
    <span key="flag" className="dj-flag">
      {start}
    </span>
  );

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-dicejump">
      <div className="dj-sum" role="group" aria-label={words.sum}>
        {dieFirst ? face : plate}
        <span aria-hidden="true">{sign}</span>
        {dieFirst ? plate : face}
        <span aria-hidden="true">= ?</span>
      </div>
      <div className="dj-road" role="img" aria-label={`${words.road} ${start}`}>
        {dir === "back" && moved ? [car, trail, flag] : [flag, trail, car]}
      </div>
      <div className="dj-row">
        <button type="button" className="dj-btn" disabled={locked || (moved && dir !== "back") || hops >= MAX_HOPS} onClick={() => hop("back")}>
          {words.back}
        </button>
        <button type="button" className="dj-btn" disabled={locked || (moved && dir !== "on") || hops >= MAX_HOPS} onClick={() => hop("on")}>
          {words.on}
        </button>
        <button type="button" className="dj-btn" disabled={locked || !moved} onClick={() => setHops(hops - 1)}>
          {ui["undo"]}
        </button>
      </div>
      <div className="dj-pad" role="group" aria-label={words.pad}>
        {Array.from({ length: 21 }, (_, n) => (
          <button
            key={n}
            type="button"
            className="dj-num"
            aria-label={`${words.land} ${n}`}
            aria-pressed={land === n}
            disabled={locked || !moved}
            onClick={() => setLand(n)}
          >
            {n}
          </button>
        ))}
      </div>
      <button type="button" className="fg-go" disabled={locked || !moved || land === null} onClick={() => send(`${dir}:${hops}:${land}`)}>
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
