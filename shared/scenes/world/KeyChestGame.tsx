import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { KeyChestGame as KeyChestData } from "./types.js";

const CSS = `
.fg--w-keychest .kc-lock{display:flex;flex-direction:column;align-items:center;gap:.3rem;padding:.6rem 1rem;border:5px solid var(--c1);border-radius:26px 26px 10px 10px;background:#fff;width:min(92vw,520px);box-sizing:border-box}
.fg--w-keychest .kc-lock--door{border-radius:120px 120px 6px 6px;padding-top:1rem}
.fg--w-keychest .kc-face{font-size:2.6rem;line-height:1}
.fg--w-keychest .kc-eq{display:flex;gap:.5rem;justify-content:center;align-items:center;margin:0;font-size:2.2rem;font-weight:900;color:var(--ink)}
.fg--w-keychest .kc-hole{min-width:1.6em;text-align:center;border:4px dashed var(--ink);border-radius:12px;background:var(--c2)}
.fg--w-keychest .kc-bar{display:flex;flex-direction:column;gap:3px;width:100%}
.fg--w-keychest .kc-row{display:flex;gap:3px}
.fg--w-keychest .kc-part{flex:1;min-width:0;text-align:center;font-weight:900;border:3px solid var(--ink);border-radius:8px;padding:.15rem 0;color:var(--ink);background:var(--c2)}
.fg--w-keychest .kc-how{margin:0;font-weight:800;text-align:center;color:var(--ink)}
.fg--w-keychest .kc-sum{display:flex;gap:.4rem;justify-content:center;align-items:center;font-size:1.6rem;font-weight:900;color:var(--ink)}
.fg--w-keychest .kc-slot{min-width:2em;min-height:48px;display:flex;align-items:center;justify-content:center;border:3px dashed var(--c1);border-radius:12px;background:#fff;padding:0 .2rem}
.fg--w-keychest .kc-line{display:flex;flex-wrap:wrap;gap:.5rem;justify-content:center}
.fg--w-keychest .kc-btn{min-width:56px;min-height:52px;border:3px solid var(--c1);border-radius:14px;background:#fff;color:var(--ink);font-size:1.5rem;font-weight:900;cursor:pointer}
.fg--w-keychest .kc-key{border-radius:999px}
.fg--w-keychest .kc-key[aria-pressed="true"]{background:var(--c2);transform:translateY(-3px)}
.fg--w-keychest .kc-pad{display:grid;grid-template-columns:repeat(5,52px);gap:.35rem;justify-content:center}
.fg--w-keychest .kc-pad .kc-btn{min-width:0;min-height:48px}
.fg--w-keychest .kc-small{font-size:1rem;min-height:48px;padding:.2rem 1.1rem;border-radius:999px}
.fg--w-keychest .kc-btn:disabled{opacity:.4;cursor:default}
`;

const OPS = [
  { op: "+", sign: "+", name: "plus" },
  { op: "-", sign: "−", name: "minus" },
  { op: "*", sign: "×", name: "times" },
  { op: "/", sign: "÷", name: "divide" },
] as const;

type Step = { t: "num"; i: number } | { t: "key"; op: string } | { t: "digit"; d: number };

/** Pick the Key: build the sum that finds the hidden number, type what it makes, and open the lock. */
export function KeyChestGame({ scene, outcome, onAnswer }: SceneRendererProps<KeyChestData>) {
  useGameStyles("w-keychest", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [steps, setSteps] = useState<Step[]>([]);
  const [peek, setPeek] = useState(false);
  const { tokens, knowns, bar, bars, place, prize, words, skin, ui } = scene;

  const used = steps.flatMap((s) => (s.t === "num" ? [s.i] : []));
  const [first, second] = used.map((i) => knowns[i]);
  const op = OPS.find((o) => steps.some((s) => s.t === "key" && s.op === o.op));
  const typed = steps.flatMap((s) => (s.t === "digit" ? [s.d] : [])).join("");
  const built = first !== undefined && second !== undefined && op !== undefined;

  const add = (step: Step, said: string): void => {
    setSteps([...steps.filter((s) => !(step.t === "key" && s.t === "key")), step]);
    announce(said);
  };
  const slot = (value: string | number | undefined) => <span className="kc-slot">{value ?? <span aria-label={words.empty}> </span>}</span>;

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-keychest">
      <div className={`kc-lock kc-lock--${place}`} role="group" aria-label={words.lock}>
        <span className="kc-face" aria-hidden="true">
          {outcome === "correct" ? prize : "🔒"}
        </span>
        <p className="kc-eq" role="img" aria-label={tokens.join(" ")}>
          {tokens.map((token, i) => (
            <span key={i} className={token === "?" ? "kc-hole" : undefined} aria-hidden="true">
              {token}
            </span>
          ))}
        </p>
        {(bars === "show" || peek) && (
          <div className="kc-bar" role="img" aria-label={`${words.picture}: ${bar.whole} = ${bar.parts.join(" | ")}`}>
            <div className="kc-row">
              <span className="kc-part">{bar.whole}</span>
            </div>
            <div className="kc-row">
              {bar.parts.map((part, i) => (
                <span key={i} className="kc-part">
                  {part}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
      {bars === "peek" && (
        <button type="button" className="kc-btn kc-small" aria-pressed={peek} onClick={() => setPeek(!peek)}>
          {peek ? words.hide : words.show}
        </button>
      )}
      <p className="kc-how">{words.how}</p>
      <div className="kc-sum" role="group" aria-label={words.sum}>
        {slot(first)}
        {slot(op?.sign)}
        {slot(second)}
        <span>=</span>
        {slot(typed === "" ? undefined : typed)}
      </div>
      <div className="kc-line">
        <div className="kc-line" role="group" aria-label={words.numbers}>
          {knowns.map((n, i) => (
            <button key={i} type="button" className="kc-btn" disabled={locked || used.includes(i)} aria-label={`${words.number} ${n}`} onClick={() => add({ t: "num", i }, `${words.number} ${n}`)}>
              {n}
            </button>
          ))}
        </div>
        <div className="kc-line" role="group" aria-label={words.keys}>
          {OPS.map((o) => (
            <button key={o.op} type="button" className="kc-btn kc-key" disabled={locked} aria-pressed={op?.op === o.op} aria-label={words[o.name]} onClick={() => add({ t: "key", op: o.op }, words[o.name])}>
              <span aria-hidden="true">🗝️ {o.sign}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="kc-pad" role="group" aria-label={words.pad}>
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((d) => (
          <button key={d} type="button" className="kc-btn" disabled={locked || !built || typed.length >= 3} onClick={() => add({ t: "digit", d }, String(d))}>
            {d}
          </button>
        ))}
      </div>
      <div className="kc-line">
        <button type="button" className="kc-btn kc-small" disabled={locked || steps.length === 0} onClick={() => setSteps(steps.slice(0, -1))}>
          {ui["undo"]}
        </button>
        <button type="button" className="fg-go" disabled={locked || !built || typed === ""} onClick={() => send(`${first}${op?.op}${second}=${Number(typed)}`)}>
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
