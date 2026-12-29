import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { BarrelGame as BarrelData } from "./types.js";

const CSS = `
.fg--w-barrel .br-crane{font-size:2.2rem;line-height:1}
.fg--w-barrel .br-dock{display:grid;grid-template-columns:repeat(5,minmax(48px,64px));gap:.35rem;justify-content:center;padding:.5rem .4rem;border-bottom:10px solid #9a6a3a;border-radius:6px}
.fg--w-barrel .br-barrel{min-width:48px;min-height:58px;border:3px solid transparent;border-radius:14px;background:#fff;font-size:2.4rem;line-height:1;cursor:pointer;padding:0}
.fg--w-barrel .br-barrel:hover:not(:disabled){border-color:var(--c1)}
.fg--w-barrel .br-gone{border:3px dashed var(--c1)}
.fg--w-barrel .br-gone span{visibility:hidden}
.fg--w-barrel .br-ship{display:grid;place-items:center;min-width:190px;padding:.5rem 1rem;border:4px solid var(--c1);border-radius:14px 14px 60px 60px;background:color-mix(in srgb,var(--c1) 14%,white)}
.fg--w-barrel .br-ship b{font-size:2.6rem;line-height:1.1}
.fg--w-barrel .br-sea{display:flex;gap:.5rem;justify-content:center;align-items:center;width:100%;min-height:52px;border-radius:12px;background:#d7efff;font-size:2rem}
.fg--w-barrel .br-sea span[data-roll]{animation:fg-pop .4s ease;display:inline-block;transform:rotate(70deg)}
.fg--w-barrel .br-how{margin:0;font-weight:800;text-align:center}
.fg--w-barrel .br-row{display:flex;flex-wrap:wrap;gap:.4rem;justify-content:center;align-items:center}
.fg--w-barrel .br-num{min-width:48px;min-height:48px;border:3px solid var(--c1);border-radius:12px;background:#fff;color:var(--ink);font-size:1.3rem;font-weight:800;cursor:pointer}
.fg--w-barrel .br-num[aria-pressed="true"]{background:var(--c2)}
.fg--w-barrel .br-num:disabled{opacity:.45;cursor:default}
.fg--w-barrel .br-roll{min-height:52px;padding:.3rem 1.3rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-size:1.05rem;font-weight:800;cursor:pointer}
.fg--w-barrel .br-roll:disabled{opacity:.45;cursor:default}
`;

const BARREL = "🛢️";

/** One Fewer Barrel: act out "one rolls away", then tap how many barrels are left. */
export function BarrelGame({ scene, outcome, onAnswer }: SceneRendererProps<BarrelData>) {
  useGameStyles("w-barrel", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { count, hidden, numbers, words, skin, ui } = scene;
  const [gone, setGone] = useState<number[]>([]); // dock: the places rolled off
  const [rolls, setRolls] = useState(0); // ship: barrels rolled out so far
  const [said, setSaid] = useState<number[]>([]); // the number tapped for each step
  const steps = hidden ? 2 : 1;
  const rolled = hidden ? rolls : gone.length;
  const ready = hidden ? rolls === 2 && said[1] !== undefined : said[0] !== undefined;

  const toggle = (i: number): void => {
    const back = gone.includes(i);
    setGone(back ? gone.filter((g) => g !== i) : [...gone, i]);
    // The count changes with every barrel moved, so a number tapped before is cleared.
    setSaid([]);
    announce(back ? `${words.barrel} ${i + 1}` : words.rolled);
  };

  const choose = (step: number, value: number): void => {
    const next = [...said];
    next[step] = value;
    setSaid(next);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-barrel">
      <div className="br-crane" aria-hidden="true">
        🏗️
      </div>
      {hidden ? (
        <div className="br-ship" role="img" aria-label={`${words.ship}, ${count}`}>
          <span aria-hidden="true">🚢 {BARREL}</span>
          <b aria-hidden="true">{count}</b>
        </div>
      ) : (
        <div className="br-dock" role="group" aria-label={words.dock}>
          {Array.from({ length: count }, (_, i) => (
            <button
              key={i}
              type="button"
              className={`br-barrel${gone.includes(i) ? " br-gone" : ""}`}
              disabled={locked}
              aria-pressed={gone.includes(i)}
              aria-label={`${words.barrel} ${i + 1}`}
              onClick={() => toggle(i)}
            >
              <span aria-hidden="true">{BARREL}</span>
            </button>
          ))}
        </div>
      )}
      <div className="br-sea" role="img" aria-label={`${words.sea}, ${rolled}`}>
        <span aria-hidden="true">🌊</span>
        {Array.from({ length: rolled }, (_, i) => (
          <span key={i} data-roll="" aria-hidden="true">
            {BARREL}
          </span>
        ))}
        <span aria-hidden="true">🌊</span>
      </div>
      <p className="br-how">{words.how}</p>
      {Array.from({ length: steps }, (_, step) => {
        const open = hidden ? rolls === step + 1 : true;
        const label = hidden ? `${step === 0 ? words.first : words.then}. ${words.left}` : words.left;
        return (
          <div key={step} className="br-row">
            {hidden ? (
              <button
                type="button"
                className="br-roll"
                disabled={locked || rolls !== step || (step === 1 && said[0] === undefined)}
                onClick={() => {
                  setRolls(step + 1);
                  announce(words.rolled);
                }}
              >
                {step === 0 ? words.roll : words.rollMore}
              </button>
            ) : null}
            <div className="br-row" role="group" aria-label={label}>
              <span className="br-how">{label}</span>
              {numbers.map((v) => (
                <button
                  key={v}
                  type="button"
                  className="br-num"
                  disabled={locked || !open}
                  aria-pressed={said[step] === v}
                  aria-label={`${words.number} ${v}`}
                  onClick={() => choose(step, v)}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>
        );
      })}
      <button
        type="button"
        className="fg-go"
        disabled={locked || !ready}
        onClick={() => send(hidden ? `${said[0]}:${said[1]}` : `${Math.min(gone.length, 2)}:${said[0]}`)}
      >
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
