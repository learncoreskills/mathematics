import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { StepDialGame as StepDialData } from "./types.js";

const CSS = `
.fg--w-stepdial .sd-tape{display:flex;flex-wrap:wrap;justify-content:center;align-items:flex-end;gap:.35rem;width:min(94vw,540px);margin:0;padding:.7rem .4rem;list-style:none;border-radius:20px;background:#fff;border:4px solid var(--c1)}
.fg--w-stepdial .sd-cell{display:grid;justify-items:center;gap:.15rem;min-width:56px}
.fg--w-stepdial .sd-jump{font-size:.8rem;font-weight:800;color:var(--ink);min-height:1.1rem}
.fg--w-stepdial .sd-box{min-width:54px;min-height:56px;display:grid;place-items:center;border-radius:12px;border:3px dashed var(--c1);font-size:1.5rem;font-weight:800;color:var(--ink)}
.fg--w-stepdial .sd-full{border-style:solid;background:color-mix(in srgb,var(--c1) 14%,white)}
.fg--w-stepdial .sd-goal{border-style:solid;background:color-mix(in srgb,var(--c2) 35%,white)}
.fg--w-stepdial .sd-new{animation:fg-pop .3s ease}
.fg--w-stepdial .sd-want{font-size:.9rem;font-weight:800;color:var(--ink)}
.fg--w-stepdial .sd-row{display:flex;flex-wrap:wrap;gap:.5rem;justify-content:center;max-width:min(94vw,420px)}
.fg--w-stepdial .sd-key{min-width:52px;min-height:52px;border-radius:14px;border:3px solid var(--c1);background:#fff;color:var(--ink);font-size:1.3rem;font-weight:800;cursor:pointer}
.fg--w-stepdial .sd-key[aria-pressed="true"]{background:var(--c2);box-shadow:inset 0 3px 0 rgba(0,0,0,.25)}
.fg--w-stepdial .sd-key:disabled{opacity:.55;cursor:default}
`;

const signed = (n: number): string => `${n > 0 ? "+" : "−"}${Math.abs(n)}`;

/** Rule Machine: set the jump on the dial so the flagged box gets its number, then type the number of the last box. */
export function StepDialGame({ scene, outcome, onAnswer }: SceneRendererProps<StepDialData>) {
  useGameStyles("w-stepdial", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [step, setStep] = useState<number | null>(null);
  const [typed, setTyped] = useState("");
  const { start, boxes, flagAt, flag, dials, words, skin, ui } = scene;

  // Nothing is printed before the child presses the button. A wrong try prints only as far as the flag, so the last
  // box is still theirs to work out.
  const printedTo = locked && step !== null ? (outcome === "correct" ? boxes - 1 : flagAt) : 0;
  const content = (i: number): string => {
    if (i === 0) return String(start);
    if (i <= printedTo && step !== null) return String(start + step * i);
    if (i === boxes - 1) return typed === "" ? "?" : typed;
    return "";
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-stepdial">
      <ol className="sd-tape" aria-label={words.tape}>
        {Array.from({ length: boxes }, (_, i) => {
          const value = content(i);
          const goal = i === flagAt;
          const tone = goal ? " sd-goal" : value !== "" && value !== "?" ? " sd-full" : "";
          return (
            <li key={i} className="sd-cell" aria-label={`${words.box} ${i + 1}: ${value === "" ? words.empty : value}${goal ? `, ${words.flag} ${flag}` : ""}`}>
              <span className="sd-jump" aria-hidden="true">
                {i === 0 ? "" : step === null ? "➜" : `${signed(step)} ➜`}
              </span>
              <span className={`sd-box${tone}${i > 0 && i <= printedTo ? " sd-new" : ""}`} aria-hidden="true">
                {value}
              </span>
              <span className="sd-want" aria-hidden="true">
                {goal ? `🚩 ${flag}` : " "}
              </span>
            </li>
          );
        })}
      </ol>
      <div className="sd-row" role="group" aria-label={words.dial}>
        {dials.map((d) => (
          <button
            key={d}
            type="button"
            className="sd-key"
            disabled={locked}
            aria-pressed={step === d}
            aria-label={`${words.rule} ${signed(d)}`}
            onClick={() => {
              setStep(d);
              announce(`${words.rule} ${signed(d)}`);
            }}
          >
            {signed(d)}
          </button>
        ))}
      </div>
      <div className="sd-row" role="group" aria-label={words.pad}>
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
          <button
            key={n}
            type="button"
            className="sd-key"
            disabled={locked || typed.length >= 2}
            aria-label={String(n)}
            onClick={() => {
              setTyped(typed + String(n));
              announce(typed + String(n));
            }}
          >
            {n}
          </button>
        ))}
      </div>
      <div className="sd-row">
        <button type="button" className="sd-key" disabled={locked || typed === ""} onClick={() => setTyped(typed.slice(0, -1))}>
          {ui["undo"]}
        </button>
        <button type="button" className="fg-go" disabled={locked || step === null || typed === ""} onClick={() => send(`${step}:${Number(typed)}`)}>
          {words.print}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
