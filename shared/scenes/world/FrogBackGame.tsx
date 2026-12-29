import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { FrogBackGame as FrogBackData } from "./types.js";

const CSS = `
.fg--w-frogback .fb-card{display:flex;align-items:center;justify-content:center;gap:.6rem;margin:0;font-size:1.7rem;font-weight:800;color:var(--ink)}
.fg--w-frogback .fb-pond{display:grid;grid-template-columns:repeat(4,1fr);gap:.5rem;width:min(94vw,420px);padding:.8rem .6rem 1.4rem;border-radius:24px;background:#cfeaf7;border:4px solid #3d86a8}
.fg--w-frogback .fb-pad{display:flex;flex-direction:column;align-items:center;justify-content:center;min-width:56px;min-height:78px;padding:.2rem;border-radius:50%;border:4px solid #1f6b35;background:#8fd46f;color:#10331b;font-size:1.6rem;font-weight:800;line-height:1.1;cursor:pointer}
.fg--w-frogback .fb-pad:nth-child(odd){transform:translateY(10px)}
.fg--w-frogback .fb-gone{opacity:.45;border-style:dashed}
.fg--w-frogback .fb-here{background:#fff6b8}
.fg--w-frogback .fb-pad:disabled{cursor:default}
.fg--w-frogback .fb-frog{font-size:1.7rem;line-height:1;animation:fg-pop .3s ease}
.fg--w-frogback .fb-dots{display:flex;flex-wrap:wrap;justify-content:center;gap:2px;max-width:44px}
.fg--w-frogback .fb-dots i{width:8px;height:8px;border-radius:50%;background:#10331b}
.fg--w-frogback .fb-row{display:flex;flex-wrap:wrap;justify-content:center;gap:.8rem}
.fg--w-frogback .fb-undo{min-width:66px;min-height:52px;border-radius:999px;border:4px solid var(--c1);background:#fff;color:var(--ink);font-size:1.1rem;font-weight:800;cursor:pointer}
.fg--w-frogback .fb-undo:disabled{opacity:.45;cursor:default}
`;

/** The hops up to and including the first one that is wrong (not 1 less, or past the stop): what the answer is judged on. */
function judged(start: number, stop: number, hops: number[]): number[] {
  let at = start;
  for (const [i, n] of hops.entries()) {
    if (at === stop || n !== at - 1) return hops.slice(0, i + 1);
    at = n;
  }
  return hops;
}

/** Frog Hops Back: tap the lily pads in backward order, then check the frog's hops. */
export function FrogBackGame({ scene, outcome, onAnswer }: SceneRendererProps<FrogBackData>) {
  useGameStyles("w-frogback", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { start, stop, pads, dots, words, skin, ui } = scene;
  const [hops, setHops] = useState<number[]>([]);
  const here = hops[hops.length - 1] ?? start;

  const say = (n: number) => announce(`${words.hop} ${String(n)}`);

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-frogback">
      <p className="fb-card" aria-hidden="true">
        🐸 {start} ➜ 🚩 {stop}
      </p>
      <div className="fb-pond" role="group" aria-label={words.pond}>
        {pads.map((n) => {
          const gone = n !== here && (n === start || hops.includes(n));
          return (
            <button
              key={n}
              type="button"
              className={`fb-pad${gone ? " fb-gone" : ""}${n === here ? " fb-here" : ""}`}
              aria-label={`${words.pad} ${String(n)}`}
              aria-current={n === here}
              disabled={locked || n === here || gone}
              onClick={() => {
                setHops([...hops, n]);
                say(n);
              }}
            >
              {n === here && (
                <span className="fb-frog" aria-hidden="true">
                  🐸
                </span>
              )}
              <span>{n}</span>
              {dots && n > 0 && (
                <span className="fb-dots" aria-hidden="true">
                  {Array.from({ length: n }, (_, i) => (
                    <i key={i} />
                  ))}
                </span>
              )}
            </button>
          );
        })}
      </div>
      <div className="fb-row">
        <button
          type="button"
          className="fb-undo"
          disabled={locked || hops.length === 0}
          onClick={() => {
            const back = hops.slice(0, -1);
            setHops(back);
            say(back[back.length - 1] ?? start);
          }}
        >
          ↩️ {ui["undo"]}
        </button>
        <button type="button" className="fg-go" disabled={locked || hops.length === 0} onClick={() => send(judged(start, stop, hops).join(">"))}>
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
