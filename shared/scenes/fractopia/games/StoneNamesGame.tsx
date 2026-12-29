import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { stoneName } from "../../../fractopia-games/stoneNames.js";
import { Frac, FracText, GameShell, useGameStyles, useSubmit } from "./GameShell.js";
import type { StoneNamesGame as Data } from "./types.js";

const CSS = `
.fg--stone-names .sn-river{display:flex;flex-wrap:wrap;justify-content:center;align-items:flex-end;row-gap:.8rem;width:100%;box-sizing:border-box;padding:.6rem .3rem;border-radius:16px;background:#bfe6f5}
.fg--stone-names .sn-step{display:flex;align-items:flex-end}
.fg--stone-names .sn-hop{display:flex;flex-direction:column;align-items:center;width:36px;margin-bottom:1.2rem;font-weight:800;font-size:.95rem}
.fg--stone-names .sn-long{width:58px}
.fg--stone-names .sn-arc{width:100%;height:14px;border:3px dashed var(--ink);border-bottom:0;border-radius:50% 50% 0 0}
.fg--stone-names .sn-spot{display:flex;flex-direction:column;align-items:center}
.fg--stone-names .sn-frog{height:2rem;font-size:1.7rem;line-height:1;animation:fg-pop .3s ease}
.fg--stone-names .sn-stone{display:flex;align-items:center;justify-content:center;gap:.2rem;width:62px;height:58px;border:3px solid var(--ink);border-radius:46% 54% 42% 58%;background:#e4ded3;font-weight:800;font-size:1.1rem}
.fg--stone-names .sn-now{background:#fff;border-style:dashed}
.fg--stone-names .sn-key{display:flex;gap:.5rem;align-items:center;margin:0;font-weight:800}
.fg--stone-names .sn-key svg{width:52px;height:52px}
.fg--stone-names .sn-row{display:flex;flex-wrap:wrap;gap:.8rem;justify-content:center;align-items:center}
.fg--stone-names .sn-name{display:flex;align-items:center;justify-content:center;gap:.3rem;min-width:72px;min-height:64px;padding:.3rem .8rem;border:3px solid var(--ink);border-radius:44% 56% 40% 60%;background:var(--c2);color:var(--ink);font:inherit;font-size:1.3rem;font-weight:800;cursor:pointer;box-shadow:0 4px 0 rgba(0,0,0,.18)}
.fg--stone-names .sn-back{min-height:48px;padding:.3rem 1rem;border:3px solid var(--ink);border-radius:14px;background:#fff;color:var(--ink);font:inherit;font-weight:800;cursor:pointer}
.fg--stone-names .sn-back:disabled{opacity:.45;cursor:default}
`;

/** A name with its fraction stacked. */
function Name({ text }: { text: string }) {
  const mixed = /^(\d+) (\d+)\/(\d+)$/.exec(text);
  return mixed ? (
    <>
      <span aria-hidden="true">{mixed[1]}</span>
      <Frac n={mixed[2]!} d={mixed[3]!} />
    </>
  ) : (
    <FracText text={text} />
  );
}

/** Name the Stone: the frog hops, the child picks the name of each stone it lands on, then checks all five. */
export function StoneNamesGame({ scene, outcome, onAnswer }: SceneRendererProps<Data>) {
  useGameStyles("stone-names", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { skin, ui, start, hops, choices, half, keep, key } = scene;
  const [picks, setPicks] = useState<number[]>([]);

  const done = picks.length === hops.length;
  const frog = Math.min(picks.length + 1, hops.length);
  const names = [start, ...picks];
  const shownName = (i: number): string | undefined => {
    const value = names[i];
    return value === undefined || (keep === "last" && !done && i !== picks.length) ? undefined : stoneName(value, half);
  };
  const hopName = (hop: number): string => (hop === 1 ? "1/4" : "1/2");
  const picture = [ui["snStart"], shownName(0) ?? ui["snHidden"], ...hops.map((hop, i) => `${ui["snHop"]} ${hopName(hop)}: ${shownName(i + 1) ?? ui["snHidden"]}`)].join(", ");
  const parts = hops.every((h) => h === 2) ? 2 : 4;

  const choose = (value: number): void => {
    if (locked || done) return;
    setPicks([...picks, value]);
    announce(`${stoneName(value, half)}. ${ui["snHopped"]}`);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="stone-names">
      {key && (
        <p className="sn-key">
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <circle cx="50" cy="50" r="45" fill="var(--c2)" stroke="currentColor" strokeWidth="5" />
            <path d={parts === 2 ? "M50 5V95" : "M50 5V95M5 50H95"} stroke="currentColor" strokeWidth="5" />
          </svg>
          {ui[parts === 2 ? "snKeyHalf" : "snKeyQuarter"]}
        </p>
      )}
      <div className="sn-river" role="img" aria-label={picture}>
        {[0, ...hops].map((hop, i) => {
          const name = shownName(i);
          return (
            <span className="sn-step" key={i}>
              {i > 0 && (
                <span className={hop === 2 ? "sn-hop sn-long" : "sn-hop"}>
                  +<FracText text={hopName(hop)} />
                  <span className="sn-arc" />
                </span>
              )}
              <span className="sn-spot">
                <span className="sn-frog">{i === frog ? "🐸" : ""}</span>
                <span className={i === frog && !done ? "sn-stone sn-now" : "sn-stone"}>
                  {name !== undefined ? <Name text={name} /> : i === frog && !done ? "?" : "〰"}
                </span>
              </span>
            </span>
          );
        })}
      </div>
      <div className="sn-row">
        {!done &&
          choices[picks.length]!.map((value) => (
            <button key={value} type="button" className="sn-name" disabled={locked} aria-label={`${ui["snPick"]} ${stoneName(value, half)}`} onClick={() => choose(value)}>
              <Name text={stoneName(value, half)} />
            </button>
          ))}
      </div>
      <div className="sn-row">
        <button type="button" className="sn-back" disabled={locked || picks.length === 0} onClick={() => setPicks(picks.slice(0, -1))}>
          {ui["snBack"]}
        </button>
        <button type="button" className="fg-go" disabled={locked || !done} onClick={() => send(picks.join("-"))}>
          {ui["snCheck"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
