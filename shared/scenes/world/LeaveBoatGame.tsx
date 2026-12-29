import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { LeaveBoatGame as LeaveBoatData } from "./types.js";

const CSS = `
.fg--w-leaveboat .lb-say{margin:0;max-width:360px;font-size:1.05rem;font-weight:800;text-align:center}
.fg--w-leaveboat .lb-sign{display:flex;flex-wrap:wrap;justify-content:center;gap:1rem;padding:.3rem .8rem;border:3px solid var(--c1);border-radius:20px;background:#fff;color:#222}
.fg--w-leaveboat .lb-want{display:flex;align-items:center;gap:.4rem;min-height:56px;font-size:2.4rem;font-weight:900}
.fg--w-leaveboat .lb-dots{display:grid;grid-template-columns:repeat(5,12px);gap:3px}
.fg--w-leaveboat .lb-dots i{width:12px;height:12px;border-radius:50%;background:#222}
.fg--w-leaveboat .lb-river{display:flex;flex-direction:column;align-items:center;width:min(94vw,340px);padding:0 0 .5rem;border-radius:18px;background:#bfe6f5;color:#222;overflow:hidden}
.fg--w-leaveboat .lb-boat{display:grid;grid-template-columns:repeat(5,56px);grid-auto-rows:56px;justify-content:center;box-sizing:border-box;width:94%;margin-top:.6rem;padding:.3rem 0;border:4px solid #6b4520;border-radius:10px 10px 56px 56px;background:#e8c48a;transition:transform 1s ease-in}
.fg--w-leaveboat .lb-gone .lb-boat{transform:translateX(120%)}
.fg--w-leaveboat button.lb-rider{width:52px;height:52px;margin:2px;padding:0;border:0;border-radius:50%;background:transparent;font-size:2.1rem;cursor:pointer}
.fg--w-leaveboat .lb-water{display:flex;flex-wrap:wrap;justify-content:center;width:100%;min-height:116px;margin-top:.5rem;border-top:4px dashed #2d7fa8}
.fg--w-leaveboat .lb-water span{display:inline-block;animation:lb-splash .35s ease-out}
.fg--w-leaveboat button:disabled{cursor:default}
@keyframes lb-splash{from{transform:translateY(-30px);opacity:.2}to{transform:none;opacity:1}}
@media (prefers-reduced-motion:reduce){.fg--w-leaveboat .lb-water span{animation:none}.fg--w-leaveboat .lb-boat{transition:none}}
`;

/** Leave Exactly: tap animals off the boat until exactly the number on the sign stays, then set off. */
export function LeaveBoatGame({ scene, outcome, onAnswer }: SceneRendererProps<LeaveBoatData>) {
  useGameStyles("w-leaveboat", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { riders, seats, dots, words, skin, ui } = scene;
  const [off, setOff] = useState<boolean[]>(() => seats.map(() => false));

  // Each animal keeps one number among its own kind, so its button name never changes.
  const nth = seats.map((kind, i) => seats.slice(0, i + 1).filter((k) => k === kind).length);

  const move = (seat: number, out: boolean) => {
    setOff((now) => now.map((was, i) => (i === seat ? out : was)));
    announce(out ? words.left : words.returned);
  };

  const animal = (seat: number, out: boolean) => {
    const rider = riders[seats[seat]!]!;
    return (
      <button
        type="button"
        className="lb-rider"
        aria-label={`${out ? rider.words.back : rider.words.off} ${String(nth[seat])}`}
        disabled={locked}
        onClick={() => move(seat, !out)}
      >
        <span aria-hidden="true">{rider.emoji}</span>
      </button>
    );
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-leaveboat">
      <p className="lb-say">{words.say}</p>
      <div className="lb-sign">
        {riders.map((rider, k) => (
          <span key={k} className="lb-want" role="img" aria-label={`${rider.words.want} ${String(rider.want)}`}>
            <span aria-hidden="true">{rider.want}</span>
            <span aria-hidden="true">{rider.emoji}</span>
            {dots && (
              <span className="lb-dots" aria-hidden="true">
                {Array.from({ length: rider.want }, (_, i) => (
                  <i key={i} />
                ))}
              </span>
            )}
          </span>
        ))}
      </div>
      <div className={outcome === "correct" ? "lb-river lb-gone" : "lb-river"}>
        <div className="lb-boat" role="group" aria-label={words.boat}>
          {seats.map((_, seat) => (
            <span key={seat}>{!off[seat] && animal(seat, false)}</span>
          ))}
        </div>
        <div className="lb-water" role="group" aria-label={words.water}>
          {seats.map((_, seat) => off[seat] && <span key={seat}>{animal(seat, true)}</span>)}
        </div>
      </div>
      <button
        type="button"
        className="fg-go"
        aria-label={words.check}
        disabled={locked}
        onClick={() => send(riders.map((_, k) => seats.filter((kind, i) => kind === k && !off[i]).length).join(","))}
      >
        <span aria-hidden="true">⛵ </span>
        {words.check}
      </button>
      {region}
    </GameShell>
  );
}
