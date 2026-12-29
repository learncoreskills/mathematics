import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { doorAnswer, EVEN, ODD } from "../../world-games/gemdoors.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { GemDoorsGame as DoorsData } from "./types.js";

const CSS = `
.fg--w-gemdoors .gd-stone{display:flex;flex-direction:column;align-items:center;gap:.4rem;width:min(92vw,300px);min-height:150px;justify-content:center;padding:.6rem;border-radius:40% 40% 24px 24px;border:5px solid var(--c1);background:#fff;color:var(--ink);animation:fg-pop .3s ease}
.fg--w-gemdoors .gd-num{font-size:3rem;font-weight:900;line-height:1}
.fg--w-gemdoors .gd-gems{display:grid;grid-template-columns:repeat(5,2rem);justify-items:center;gap:2px;font-size:1.5rem;line-height:1.3}
.fg--w-gemdoors .gd-gems span:nth-child(3n+1){transform:translate(3px,-3px) rotate(-12deg)}
.fg--w-gemdoors .gd-gems span:nth-child(3n+2){transform:translate(-2px,4px) rotate(9deg)}
.fg--w-gemdoors .gd-wait{margin:0;font-weight:800;color:var(--ink)}
.fg--w-gemdoors .gd-doors{display:grid;grid-template-columns:1fr 1fr;gap:.6rem;width:min(96vw,440px)}
.fg--w-gemdoors .gd-cave{display:flex;flex-direction:column;align-items:center;gap:.4rem;padding:.4rem;border-radius:60px 60px 16px 16px;border:4px solid var(--c1);background:color-mix(in srgb,var(--c2) 30%,white)}
.fg--w-gemdoors button.gd-door{width:100%;min-height:96px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.2rem;border:0;background:transparent;color:var(--ink);font-size:1.05rem;font-weight:900;cursor:pointer}
.fg--w-gemdoors button.gd-door span[aria-hidden]{font-size:2.2rem;line-height:1.1}
.fg--w-gemdoors .gd-in{display:flex;flex-wrap:wrap;justify-content:center;gap:.3rem;min-height:52px}
.fg--w-gemdoors button.gd-chip{width:52px;height:52px;border-radius:50%;border:3px solid var(--ink);background:#fff;color:var(--ink);font-size:1.4rem;font-weight:900;cursor:pointer}
.fg--w-gemdoors button:focus-visible{outline:4px solid var(--ink);outline-offset:2px}
.fg--w-gemdoors button:disabled{cursor:default;opacity:.6}
`;

/** Gem doors: send each number stone through the door for pairs or the door for one left over. */
export function GemDoorsGame({ scene, outcome, onAnswer }: SceneRendererProps<DoorsData>) {
  useGameStyles("w-gemdoors", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [placed, setPlaced] = useState<Record<number, string>>({});
  const { numbers, gems, words, skin, ui } = scene;
  const next = numbers.find((n) => placed[n] === undefined);

  const put = (door: string, name: string) => {
    if (next === undefined) return;
    setPlaced({ ...placed, [next]: door });
    announce(`${String(next)}: ${name}`);
  };
  const takeBack = (n: number) => {
    const rest = { ...placed };
    delete rest[n];
    setPlaced(rest);
    announce(`${words.back} ${String(n)}`);
  };

  const cave = (door: string, name: string, sign: string) => (
    <div className="gd-cave">
      <button type="button" className="gd-door" aria-label={name} disabled={locked || next === undefined} onClick={() => put(door, name)}>
        <span aria-hidden="true">{sign}</span>
        {name}
      </button>
      <div className="gd-in" role="group" aria-label={`${words.inside} ${name}`}>
        {numbers
          .filter((n) => placed[n] === door)
          .map((n) => (
            <button key={n} type="button" className="gd-chip" aria-label={`${words.back} ${String(n)}`} disabled={locked} onClick={() => takeBack(n)}>
              {n}
            </button>
          ))}
      </div>
    </div>
  );

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-gemdoors">
      {next === undefined ? (
        <div className="gd-stone">
          <p className="gd-wait">{words.all}</p>
        </div>
      ) : (
        <div key={next} className="gd-stone" role="group" aria-label={`${words.stone} ${String(next)}`}>
          <span className="gd-num">{next}</span>
          {gems ? (
            <span className="gd-gems" role="img" aria-label={words.gems}>
              {Array.from({ length: next }, (_, i) => (
                <span key={i} aria-hidden="true">
                  💎
                </span>
              ))}
            </span>
          ) : null}
        </div>
      )}
      <p className="gd-wait">
        {words.waiting} {numbers.filter((n) => placed[n] === undefined && n !== next).length}
      </p>
      <div className="gd-doors">
        {cave(EVEN, words.even, "👫")}
        {cave(ODD, words.odd, "🧍")}
      </div>
      <button type="button" className="fg-go" disabled={locked || next !== undefined} onClick={() => send(doorAnswer(numbers, (n) => placed[n] ?? ""))}>
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
