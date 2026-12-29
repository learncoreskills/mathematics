import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import { Cash } from "./CoinBeltGame.js";
import type { CoinRaceGame as CoinRaceData } from "./types.js";

const CSS = `
.fg--w-coinrace .cr-track{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:.6rem .15rem;width:min(96vw,460px);padding:.6rem;border-radius:20px;border:5px solid var(--c1);background:#fff}
.fg--w-coinrace .cr-lane{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:.15rem;border-bottom:4px solid #48566a}
.fg--w-coinrace .cr-runner{height:2rem;font-size:1.7rem;line-height:2rem}
.fg--w-coinrace .cr-hop{animation:cr-hop .5s ease-out}
.fg--w-coinrace .cr-lane svg{width:100%;max-width:64px;height:auto}
.fg--w-coinrace .cr-flag{display:grid;place-items:center;width:100%;max-width:64px;min-height:40px;border:3px solid var(--c2);border-radius:10px;background:#fff7d6;color:var(--ink);font-weight:900;font-size:1.25rem}
.fg--w-coinrace .cr-flag[data-next="true"]{outline:4px solid var(--ink)}
.fg--w-coinrace .cr-noflag{min-height:46px}
.fg--w-coinrace .cr-end{align-self:center;justify-self:center;font-size:2rem}
.fg--w-coinrace .cr-typed{display:grid;place-items:center;min-width:120px;min-height:56px;border:4px dashed var(--c1);border-radius:14px;background:#fff;color:var(--ink);font-weight:900;font-size:1.8rem}
.fg--w-coinrace .cr-pad{display:grid;grid-template-columns:repeat(5,minmax(48px,64px));gap:.35rem}
.fg--w-coinrace .cr-key,.fg--w-coinrace .cr-act{min-width:48px;min-height:48px;border:3px solid var(--c1);border-radius:14px;background:#fff;color:var(--ink);font-weight:900;font-size:1.3rem;cursor:pointer}
.fg--w-coinrace .cr-act{padding:.3rem 1.2rem;border-radius:999px;font-size:1.1rem}
.fg--w-coinrace .cr-actions{display:flex;flex-wrap:wrap;justify-content:center;gap:.6rem}
.fg--w-coinrace button:focus-visible{outline:4px solid var(--ink)}
.fg--w-coinrace button:disabled{opacity:.45;cursor:default}
@keyframes cr-hop{0%{transform:translate(-30px,0)}50%{transform:translate(-15px,-18px)}100%{transform:none}}
@media (prefers-reduced-motion:reduce){.fg--w-coinrace .cr-hop{animation:none}}
`;

/** Coin Row Race: type the money passed at each flag and the runner hops there; then finish the race. */
export function CoinRaceGame({ scene, outcome, onAnswer }: SceneRendererProps<CoinRaceData>) {
  useGameStyles("w-coinrace", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { value, count, flags, words, skin, ui } = scene;
  const [landed, setLanded] = useState<number[]>([]);
  const [typed, setTyped] = useState("");

  const done = landed.length === flags.length;
  const runnerAt = landed.length === 0 ? 0 : flags[landed.length - 1]!;
  const runner = (at: number) => (
    <span className={`cr-runner${at > 0 && at === runnerAt ? " cr-hop" : ""}`} aria-hidden="true">
      {at === runnerAt ? "🏃" : ""}
    </span>
  );

  const hop = (): void => {
    const number = Number(typed);
    setLanded([...landed, number]);
    setTyped("");
    announce(`${words.flag} ${landed.length + 1}: ${number}`);
  };
  const undo = (): void => {
    if (typed !== "") setTyped(typed.slice(0, -1));
    else setLanded(landed.slice(0, -1));
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-coinrace">
      <div className="cr-track" role="group" aria-label={words.track}>
        <div className="cr-lane" role="img" aria-label={words.start}>
          {runner(0)}
          <span className="cr-end">🚦</span>
          <span className="cr-noflag" />
        </div>
        {Array.from({ length: count }, (_, i) => {
          const at = i + 1;
          const flag = flags.indexOf(at);
          const shown = flag < 0 ? undefined : landed[flag];
          const name = `${words.coinPiece} ${value}`;
          return (
            <div key={at} className="cr-lane">
              {runner(at)}
              <span role="img" aria-label={`${name}, ${at}`}>
                <Cash money={{ id: `coin${value}`, kind: "coin", value }} />
              </span>
              {flag < 0 ? (
                <span className="cr-noflag" />
              ) : (
                <span className="cr-flag" role="img" data-next={flag === landed.length} aria-label={`${words.flag} ${flag + 1}: ${shown ?? words.empty}`}>
                  {shown ?? "🚩"}
                </span>
              )}
            </div>
          );
        })}
        <span className="cr-end" role="img" aria-label={words.finish}>
          🏁
        </span>
      </div>
      <output className="cr-typed" aria-label={words.typed}>
        {typed === "" ? "?" : typed}
      </output>
      <div className="cr-pad" role="group" aria-label={words.pad}>
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((d) => (
          <button key={d} type="button" className="cr-key" aria-label={`${words.digit} ${d}`} disabled={locked || done || typed.length >= 2} onClick={() => setTyped(typed + String(d))}>
            {d}
          </button>
        ))}
      </div>
      <div className="cr-actions">
        <button type="button" className="cr-act" disabled={locked || done || typed === ""} onClick={hop}>
          {words.hop}
        </button>
        <button type="button" className="cr-act" disabled={locked || (typed === "" && landed.length === 0)} onClick={undo}>
          {ui["undo"]}
        </button>
        <button type="button" className="fg-go" disabled={locked || !done} onClick={() => send(landed.join("_"))}>
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
