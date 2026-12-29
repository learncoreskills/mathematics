import { Fragment, useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { judgeUndo, runJob, type UndoJob, type UndoPick } from "../../world-games/undodoubler.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { UndoDoublerGame as UndoDoublerData } from "./types.js";

const CSS = `
.fg--w-undodoubler .ud-belt{display:flex;align-items:center;justify-content:center;gap:.4rem;flex-wrap:wrap;color:var(--ink);font-weight:900}
.fg--w-undodoubler .ud-box{min-width:76px;height:76px;display:grid;place-items:center;border:4px dashed var(--c1);border-radius:16px;background:#fff;font-size:2rem}
.fg--w-undodoubler .ud-out{border-style:solid;border-color:var(--ink);background:color-mix(in srgb,var(--c2) 30%,white)}
.fg--w-undodoubler .ud-machine{display:flex;flex-direction:column;align-items:center;gap:.2rem;min-width:150px;padding:.6rem;border:4px solid var(--ink);border-radius:20px;background:var(--c1);color:#fff;text-align:center}
.fg--w-undodoubler .ud-back{min-height:2rem;padding:0 .6rem;border-radius:999px;background:#fff;color:var(--ink)}
.fg--w-undodoubler .ud-line{margin:0;font-size:1.6rem;font-weight:900;text-align:center;color:var(--ink)}
.fg--w-undodoubler .ud-pad{display:flex;flex-direction:column;align-items:center;gap:.3rem;font-weight:800;color:var(--ink)}
.fg--w-undodoubler .ud-keys{display:flex;flex-wrap:wrap;gap:.35rem;justify-content:center;max-width:560px}
.fg--w-undodoubler .ud-key{min-width:48px;height:48px;padding:0 .5rem;border:3px solid var(--c1);border-radius:16px;background:#fff;color:var(--ink);font-size:1.3rem;font-weight:900;cursor:pointer}
.fg--w-undodoubler .ud-key[aria-pressed="true"]{background:var(--c2)}
.fg--w-undodoubler .ud-key:disabled{opacity:.5;cursor:default}
.fg--w-undodoubler .ud-actions{display:flex;gap:.8rem;flex-wrap:wrap;justify-content:center}
.fg--w-undodoubler .ud-undo{min-height:48px;padding:.3rem 1.2rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
`;

const SIGN: Record<UndoJob, string> = { double: "👯", halve: "✂️" };
const NUMBERS = Array.from({ length: 20 }, (_, i) => i + 1);
type Draft = Partial<UndoPick>[];

/** Undo the Doubler: flip each machine's lever to the opposite job and pick the number that went in. */
export function UndoDoublerGame({ scene, outcome, onAnswer }: SceneRendererProps<UndoDoublerData>) {
  useGameStyles("w-undodoubler", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { machines, out, support, words, skin, ui } = scene;
  const [history, setHistory] = useState<Draft[]>([machines.map(() => ({}))]);
  const draft = history[history.length - 1]!;
  const count = machines.length;
  const done = (p: Partial<UndoPick>): p is UndoPick => p.job !== undefined && p.n !== undefined;

  const set = (step: number, change: Partial<UndoPick>, spoken: string): void => {
    setHistory([...history, draft.map((p, i) => (i === step ? { ...p, ...change } : p))]);
    announce(spoken);
  };

  // Step 0 undoes the last machine; with two machines the second step waits for the first.
  const open = count > 1 && done(draft[0]!) ? 2 : 1;

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-undodoubler">
      <div className="ud-belt" role="group" aria-label={words.belt}>
        {machines.map((machine, m) => {
          const step = count - 1 - m;
          const chosen = draft[step]!;
          const label = m === 0 ? (count > 1 ? words.start : words.numberIn) : words.middle;
          return (
            <Fragment key={m}>
              <span className="ud-box" role="img" aria-label={`${label}: ${chosen.n ?? "?"}`}>
                {chosen.n ?? "?"}
              </span>
              <span aria-hidden="true">➡️</span>
              <span className="ud-machine">
                <span aria-hidden="true">⚙️ {SIGN[machine]}</span>
                <span>{machine === "double" ? words.doubles : words.halves}</span>
                <span className="ud-back">{chosen.job === undefined ? "" : `⬅️ ${words[chosen.job]}`}</span>
              </span>
              <span aria-hidden="true">➡️</span>
            </Fragment>
          );
        })}
        <span className="ud-box ud-out" role="img" aria-label={`${words.out}: ${out}`}>
          {out} ⚡
        </span>
      </div>
      {support && outcome !== "correct" ? (
        <p className="ud-line">{machines[0] === "double" ? `? + ? = ${out}` : `${out} + ${out} = ?`}</p>
      ) : null}
      {outcome === "correct"
        ? draft.map((p, i) => {
            if (!done(p)) return null;
            const after = runJob(machines[count - 1 - i]!, p.n);
            const [big, little] = machines[count - 1 - i] === "double" ? [after, p.n] : [p.n, after];
            return (
              <p key={i} className="ud-line">
                {`${words.double} ${little} = ${big} · ${words.halfOf} ${big} = ${little}`}
              </p>
            );
          })
        : null}
      {draft.slice(0, open).map((chosen, step) => {
        const lever = count === 1 ? words.lever : step === 0 ? words.lever2 : words.lever1;
        const number = count === 1 ? words.numberIn : step === 0 ? words.middle : words.start;
        return (
          <Fragment key={step}>
            <div className="ud-pad" role="group" aria-label={lever}>
              <span aria-hidden="true">{lever}</span>
              <div className="ud-keys">
                {(["double", "halve"] as const).map((job) => (
                  <button
                    key={job}
                    type="button"
                    className="ud-key"
                    aria-label={`${lever}: ${words[job]}`}
                    aria-pressed={chosen.job === job}
                    disabled={locked}
                    onClick={() => set(step, { job }, `${lever}: ${words[job]}`)}
                  >
                    {SIGN[job]} {words[job]}
                  </button>
                ))}
              </div>
            </div>
            <div className="ud-pad" role="group" aria-label={number}>
              <span aria-hidden="true">{number}</span>
              <div className="ud-keys">
                {NUMBERS.map((n) => (
                  <button
                    key={n}
                    type="button"
                    className="ud-key"
                    aria-label={`${number} ${n}`}
                    aria-pressed={chosen.n === n}
                    disabled={locked}
                    onClick={() => set(step, { n }, `${number} ${n}`)}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
          </Fragment>
        );
      })}
      <div className="ud-actions">
        <button type="button" className="ud-undo" disabled={locked || history.length === 1} onClick={() => setHistory(history.slice(0, -1))}>
          {ui["undo"]}
        </button>
        <button type="button" className="fg-go" disabled={locked || !draft.every(done)} onClick={() => send(judgeUndo(machines, out, draft.filter(done)))}>
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
