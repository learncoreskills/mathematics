import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { PitPairsGame as PitData } from "./types.js";

const CSS = `
.fg--w-pitpairs .pp{display:flex;flex-direction:column;align-items:center;gap:.7rem;width:100%;max-width:34rem;margin:0 auto;color:var(--ink);font-weight:900}
.fg--w-pitpairs .pp-signs{display:flex;flex-wrap:wrap;justify-content:center;gap:.4rem;margin:0;padding:0;list-style:none}
.fg--w-pitpairs .pp-signs li{padding:6px 12px;border:3px solid var(--ink);border-radius:10px;background:#fff;font-size:1.1rem;opacity:.65}
.fg--w-pitpairs .pp-signs li[aria-current="step"]{opacity:1;border-width:5px;background:var(--c2);font-size:1.3rem}
.fg--w-pitpairs .pp-signs li.pp-made{opacity:1}
.fg--w-pitpairs .pp-sum{margin:0;padding:8px 18px;border:5px solid var(--c1);border-radius:18px;background:#fff;font-size:2.4rem;line-height:1.2;white-space:nowrap}
.fg--w-pitpairs .pp-rule{margin:0;text-align:center;font-size:1.15rem}
.fg--w-pitpairs .pp-lane{display:flex;flex-wrap:wrap;justify-content:center;gap:.6rem;width:100%;max-width:25rem;padding:10px 0;border-top:4px dashed var(--ink);border-bottom:4px dashed var(--ink)}
.fg--w-pitpairs .pp-tyre{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;width:5rem;height:5rem;padding:0;box-sizing:border-box;border:9px solid var(--ink);border-radius:50%;background:#fff;color:var(--ink);font-size:1.7rem;line-height:1;font-weight:900;cursor:pointer}
.fg--w-pitpairs .pp-tyre:focus-visible{outline:4px solid var(--c1);outline-offset:3px}
.fg--w-pitpairs .pp-tyre[aria-pressed="true"]{background:var(--c2);border-color:var(--c1);transform:translateY(-4px)}
.fg--w-pitpairs .pp-tyre.pp-used{visibility:hidden}
.fg--w-pitpairs .pp-dots{display:grid;grid-template-columns:repeat(3,.5rem);gap:2px}
.fg--w-pitpairs .pp-dots i{width:.5rem;height:.5rem;border-radius:50%;background:var(--c1)}
`;

/** Pit Stop Pairs: for the lit sign, tap two tyres that make it. A pair that does not fit ends the try. No timer. */
export function PitPairsGame({ scene, outcome, onAnswer }: SceneRendererProps<PitData>) {
  useGameStyles("w-pitpairs", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [taken, setTaken] = useState<[number, number][]>([]);
  const [picked, setPicked] = useState<number | null>(null);
  const [last, setLast] = useState<[number, number] | null>(null);
  const { tyres, calls, words, skin, ui } = scene;

  const fits = ([a, b]: [number, number], k: number): boolean => (calls[k]!.op === "+" ? a + b : b - a) === calls[k]!.target;
  const lit = taken.length;
  const call = calls[lit];
  const used = new Set(taken.flat());
  const written = ([a, b]: [number, number], k: number): string => {
    const { op } = calls[k]!;
    return op === "+" ? `${a} + ${b} = ${a + b}` : `${b} − ${a} = ${b - a}`;
  };
  const asked = (k: number): string => `▢ ${calls[k]!.op} ▢ = ${calls[k]!.target}`;
  const spoken = (k: number): string =>
    `${words.sign}: ${calls[k]!.op === "+" ? words.plus : words.minus}. ${(calls[k]!.op === "+" ? words.rulePlus : words.ruleMinus).replace("#", String(calls[k]!.target))}`;

  const tap = (n: number): void => {
    if (locked || !call) return;
    if (picked === null || picked === n) {
      setPicked(picked === n ? null : n);
      return;
    }
    const pair: [number, number] = [Math.min(picked, n), Math.max(picked, n)];
    const answer = [...taken, pair].map(([a, b]) => `${a}+${b}`).join("/");
    setPicked(null);
    if (!fits(pair, lit)) {
      // Show what the two tyres really make, next to what the sign asks.
      setLast(pair);
      announce(written(pair, lit));
      send(answer);
      return;
    }
    setTaken([...taken, pair]);
    setLast(null);
    if (lit + 1 < calls.length) announce(`${written(pair, lit)}. ${words.next} ${spoken(lit + 1)}`);
    else {
      announce(`${written(pair, lit)}. ${words.done}`);
      send(answer);
    }
  };

  let sum: string;
  if (last) sum = written(last, lit);
  else if (!call) sum = written(taken[taken.length - 1]!, taken.length - 1);
  else sum = `${picked ?? "▢"} ${call.op} ▢ = ${call.target}`;
  // A minus sign is not "take 1 away": say what the two tyres must do. "#" stands for the sign's number.
  const rule = call ? (call.op === "+" ? words.rulePlus : words.ruleMinus).replace("#", String(call.target)) : null;

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-pitpairs">
      <div className="pp">
        <ol className="pp-signs" aria-label={words.signs}>
          {calls.map((_, k) => (
            <li key={k} className={k < taken.length ? "pp-made" : undefined} aria-current={k === lit ? "step" : undefined}>
              {k < taken.length ? `✔ ${written(taken[k]!, k)}` : asked(k)}
            </li>
          ))}
        </ol>
        <p className="pp-sum">{sum}</p>
        {rule ? <p className="pp-rule">{rule}</p> : null}
        <div className="pp-lane" role="group" aria-label={words.lane}>
          {tyres.map((n) => (
            <button
              key={n}
              type="button"
              className={`pp-tyre${used.has(n) ? " pp-used" : ""}`}
              aria-label={used.has(n) ? `${words.tyre} ${n}, ${words.used}` : `${words.tyre} ${n}`}
              aria-pressed={picked === n || (last?.includes(n) ?? false)}
              disabled={locked || used.has(n)}
              onClick={() => tap(n)}
            >
              <span aria-hidden="true">{n}</span>
              {scene.dots ? (
                <span className="pp-dots" aria-hidden="true">
                  {Array.from({ length: n }, (_, i) => (
                    <i key={i} />
                  ))}
                </span>
              ) : null}
            </button>
          ))}
        </div>
      </div>
      {region}
    </GameShell>
  );
}
