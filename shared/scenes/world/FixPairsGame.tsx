import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { judgeFix } from "../../world-games/fixpairs.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { FixPairsGame as FixPairsData } from "./types.js";

const CSS = `
.fg--w-fixpairs .fx-crowd{display:flex;flex-wrap:wrap;justify-content:center;align-content:center;gap:8px;width:min(94vw,400px);min-height:150px;padding:14px 6px;border-radius:22px;border:4px solid var(--c1);background:#fff}
.fg--w-fixpairs .fx-one{display:flex;align-items:center;justify-content:center;width:52px;height:52px;font-size:2.2rem;line-height:1}
.fg--w-fixpairs .fx-nest{display:flex;gap:2px;padding:4px;border-radius:999px;border:3px solid var(--c1);background:color-mix(in srgb,var(--c2) 30%,white)}
.fg--w-fixpairs .fx-empty{border-radius:50%;border:3px dashed var(--ink);box-sizing:border-box}
.fg--w-fixpairs .fx-row{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:.5rem;width:min(96vw,420px)}
.fg--w-fixpairs .fx-step{margin:0;text-align:center;font-size:1.25rem;font-weight:900}
.fg--w-fixpairs button.fx-pick{min-width:52px;min-height:52px;padding:.2rem .8rem;border:3px solid var(--c1);border-radius:14px;background:#fff;color:var(--ink);font-size:1.15rem;font-weight:800;cursor:pointer}
.fg--w-fixpairs button.fx-pick[aria-pressed="true"]{background:#ffe27a;border-color:var(--ink)}
.fg--w-fixpairs button.fx-pick:focus-visible{outline:4px solid var(--ink);outline-offset:2px}
.fg--w-fixpairs button.fx-pick:disabled{cursor:default;opacity:.5}
`;

const PAIR_NUMBERS = [1, 2, 3, 4, 5, 6];

/** One short step at a time. `left` is answered on the untouched group, before anything can change. */
type Step = "left" | "fix" | "count";

export function FixPairsGame({ scene, outcome, onAnswer }: SceneRendererProps<FixPairsData>) {
  useGameStyles("w-fixpairs", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { mode, n, want, more, gap, face, words, skin, ui } = scene;
  const [step, setStep] = useState<Step>("left");
  const [total, setTotal] = useState(n);
  const [saidLeft, setSaidLeft] = useState<boolean | null>(null);
  const [saidPairs, setSaidPairs] = useState<number | null>(null);

  const fixLine = mode === "tidy" ? words.stepFix : mode === "goal" ? `${words.stepGoal} ${String(want)}` : more ? words.stepMore : words.stepSame;
  const line = { left: words.stepLeft, fix: fixLine, count: words.stepCount };
  const go = (to: Step) => {
    setStep(to);
    announce(line[to]);
  };

  // In tier 2 the odd one stands outside the boxes; elsewhere it sits in a half-empty box.
  const outside = mode === "goal" && total % 2 === 1;
  const boxes = outside ? Math.floor(total / 2) : Math.ceil(total / 2);
  const half = total % 2 === 1 && !outside ? (total === n ? gap : boxes - 1) : -1;

  const change = (by: number) => {
    setTotal(total + by);
    announce(`${words.group}: ${String(total + by)}`);
  };
  const creature = (i: number) => (
    <span key={i} className="fx-one" role="img" aria-label={`${words.creature} ${String(i + 1)}`}>
      {face}
    </span>
  );
  const toggle = (name: string, shown: string, on: boolean, set: () => void) => (
    <button key={name} type="button" className="fx-pick" aria-label={name} aria-pressed={on} disabled={locked} onClick={set}>
      {shown}
    </button>
  );
  const button = (name: string, shown: string, off: boolean, act: () => void) => (
    <button type="button" className="fx-pick" aria-label={name} disabled={locked || off} onClick={act}>
      {shown}
    </button>
  );
  const check = (off: boolean) => (
    <button
      type="button"
      className="fg-go"
      aria-label={words.check}
      disabled={locked || off}
      onClick={() => {
        if (saidLeft !== null) send(judgeFix(scene, { total, saidLeft, ...(saidPairs !== null && { saidPairs }) }));
      }}
    >
      ✔ {words.check}
    </button>
  );

  // The first friend of box k; boxes after a half-empty one start one seat earlier.
  const first = (k: number) => 2 * k - (half >= 0 && k > half ? 1 : 0);
  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-fixpairs">
      <div className="fx-crowd" role="group" aria-label={words.group}>
        {Array.from({ length: boxes }, (_, k) => (
          <span key={`box${String(k)}`} className="fx-nest">
            {creature(first(k))}
            {k === half ? <span className="fx-one fx-empty" role="img" aria-label={words.partner} /> : creature(first(k) + 1)}
          </span>
        ))}
        {outside ? creature(total - 1) : null}
      </div>
      {step === "left" ? (
        <>
          <div className="fx-row" role="group" aria-label={words.stepLeft}>
            {toggle(words.yes, words.yes, saidLeft === true, () => setSaidLeft(true))}
            {toggle(words.no, words.no, saidLeft === false, () => setSaidLeft(false))}
          </div>
          {button(words.next, `${words.next} ➜`, saidLeft === null, () => go("fix"))}
        </>
      ) : (
        <p className="fx-step">{line[step]}</p>
      )}
      {step === "fix" ? (
        <>
          <div className="fx-row">
            {button(words.remove, `− ${face}`, total <= n - 1, () => change(-1))}
            {button(words.add, `+ ${face}`, total >= n + 1, () => change(1))}
          </div>
          {mode === "goal" ? check(false) : button(words.next, `${words.next} ➜`, false, () => go("count"))}
        </>
      ) : null}
      {step === "count" ? (
        <>
          <div className="fx-row">{PAIR_NUMBERS.map((v) => toggle(`${words.pairsName} ${String(v)}`, String(v), saidPairs === v, () => setSaidPairs(v)))}</div>
          {check(saidPairs === null)}
        </>
      ) : null}
      {region}
    </GameShell>
  );
}
