import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { judgeClimb, type Climb } from "../../world-games/towerclimb.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { TowerClimbGame as TowerClimbData } from "./types.js";

const CSS = `
.fg--w-towerclimb .tc-tower{display:flex;flex-direction:column;align-items:center;gap:.3rem;margin:0 auto;padding:.6rem;width:min(100%,260px);border:4px solid var(--c1);border-radius:18px 18px 6px 6px;background:#fff;color:var(--ink)}
.fg--w-towerclimb .tc-floor{width:100%;text-align:center;font-size:1.5rem;font-weight:900;border-bottom:6px solid var(--c1)}
.fg--w-towerclimb .tc-ladder{display:flex;flex-direction:column;align-items:center;gap:6px;min-height:56px;justify-content:center;font-size:1.3rem;font-weight:900;border-left:5px solid var(--c2);border-right:5px solid var(--c2);padding:.3rem .6rem;min-width:90px}
.fg--w-towerclimb .tc-rung{display:block;width:70px;height:6px;border-radius:3px;background:var(--c2)}
.fg--w-towerclimb .tc-pad{display:flex;flex-direction:column;align-items:center;gap:.4rem;font-weight:800;color:var(--ink)}
.fg--w-towerclimb .tc-keys,.fg--w-towerclimb .tc-actions{display:flex;flex-wrap:wrap;gap:.5rem;justify-content:center;max-width:560px;margin:0 auto}
.fg--w-towerclimb button.tc-key,.fg--w-towerclimb button.tc-undo{min-width:48px;min-height:48px;padding:.3rem .7rem;border:3px solid var(--c1);border-radius:16px;background:#fff;color:var(--ink);font-size:1.3rem;font-weight:900;cursor:pointer}
.fg--w-towerclimb button[aria-pressed="true"]{background:color-mix(in srgb,var(--c2) 45%,white)}
.fg--w-towerclimb button:disabled{cursor:default}
.fg--w-towerclimb .tc-line{margin:0;text-align:center;font-size:1.4rem;font-weight:900;color:var(--ink)}
`;

const upTo = (n: number): number[] => Array.from({ length: n }, (_, i) => i + 1);

/** Climb the Gap: pick a ladder to floor 10, a ladder from 10 to the top, then the length of the whole climb. */
export function TowerClimbGame({ scene, outcome, onAnswer }: SceneRendererProps<TowerClimbData>) {
  useGameStyles("w-towerclimb", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { low, high, floors, rungs, words, skin, ui } = scene;
  const [history, setHistory] = useState<Climb[]>([{}]);
  const climb = history[history.length - 1]!;
  const climbed = climb.first !== undefined && climb.second !== undefined;

  const set = (change: Climb, spoken: string): void => {
    setHistory([...history, { ...climb, ...change }]);
    announce(spoken);
  };

  /** One ladder in the tower. It never stretches to the floors, so it cannot show whether it fits. */
  const ladder = (word: string, n: number | undefined) => (
    <div className="tc-ladder" role="img" aria-label={`${word}: ${n ?? "?"}`}>
      {rungs && n !== undefined ? upTo(n).map((i) => <span key={i} className="tc-rung" />) : null}
      <span>🪜 {n === undefined ? "?" : `+${n}`}</span>
    </div>
  );

  const pad = (word: string, max: number, key: keyof Climb) => (
    <div className="tc-pad" role="group" aria-label={word}>
      <span aria-hidden="true">{word}</span>
      <div className="tc-keys">
        {upTo(max).map((n) => (
          <button key={n} type="button" className="tc-key" aria-label={`${word} ${n}`} aria-pressed={climb[key] === n} disabled={locked} onClick={() => set(key === "first" ? { first: n } : key === "second" ? { second: n } : { total: n }, `${word} ${n}`)}>
            {n}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-towerclimb">
      <p className="tc-line">{floors && rungs ? `${low} + ? = ${high}` : `${high} − ${low} = ?`}</p>
      <div className="tc-tower" role="group" aria-label={words.tower}>
        <div className="tc-floor">🏁 {floors ? high : "?"}</div>
        {ladder(words.second, climb.second)}
        <div className="tc-floor">
          ⛺ {words.rest}: 10
        </div>
        {ladder(words.first, climb.first)}
        <div className="tc-floor">🧗 {floors ? low : "?"}</div>
      </div>
      {pad(words.first, 9, "first")}
      {pad(words.second, 9, "second")}
      {climbed ? pad(words.total, 18, "total") : null}
      {climb.total === undefined ? null : (
        <p className="tc-line">
          {words.rungs}: {climb.total}
        </p>
      )}
      {outcome === "correct" ? (
        <p className="tc-line">
          {low} + {high - low} = {high}, {high} − {low} = {high - low}
        </p>
      ) : null}
      <div className="tc-actions">
        <button type="button" className="tc-undo" disabled={locked || history.length === 1} onClick={() => setHistory(history.slice(0, -1))}>
          {ui["undo"]}
        </button>
        <button type="button" className="fg-go" disabled={locked || !climbed || climb.total === undefined} onClick={() => send(judgeClimb(low, high, climb))}>
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
