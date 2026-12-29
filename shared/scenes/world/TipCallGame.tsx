import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { TipCallGame as TipData } from "./types.js";

const CSS = `
.fg--w-tipcall .tc-list{display:flex;flex-direction:column;gap:.8rem;width:min(96vw,540px);margin:0;padding:0;list-style:none}
.fg--w-tipcall .tc-card{display:flex;flex-direction:column;align-items:center;gap:.35rem;padding:.5rem;border:3px solid color-mix(in srgb,var(--c1) 40%,white);border-radius:18px;background:#fff}
.fg--w-tipcall .tc-scale{width:100%;max-width:400px;display:flex;flex-direction:column;align-items:center;padding:14px 0 0}
.fg--w-tipcall .tc-beam{width:100%;display:flex;justify-content:space-between;align-items:flex-end;border-bottom:8px solid var(--ink);border-radius:4px;transition:transform .7s ease}
.fg--w-tipcall .tc-pan{width:42%;min-height:52px;display:grid;place-items:center;margin-bottom:2px;border:3px solid #6b3f16;border-radius:10px 10px 22px 22px;background:#f2c276;color:#2b1704;font-size:1.5rem;font-weight:900;white-space:nowrap}
.fg--w-tipcall .tc-foot{font-size:1.5rem;line-height:1;color:var(--ink)}
.fg--w-tipcall .tc-claim{margin:0;display:flex;gap:.5rem;flex-wrap:wrap;justify-content:center;align-items:center;font-size:1.3rem;font-weight:900;color:var(--ink)}
.fg--w-tipcall .tc-verdict{padding:.1rem .7rem;border-radius:999px;border:2px solid var(--ink);font-size:1rem}
.fg--w-tipcall .tc-calls{display:grid;grid-template-columns:repeat(3,1fr);gap:.4rem;width:100%}
.fg--w-tipcall .tc-call{min-height:56px;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:.2rem;border:3px solid var(--c1);border-radius:14px;background:#fff;color:var(--ink);font-weight:800;font-size:.85rem;line-height:1.15;cursor:pointer}
.fg--w-tipcall .tc-call b{font-size:1.5rem;line-height:1}
.fg--w-tipcall .tc-call[aria-pressed="true"]{background:var(--ink);border-color:var(--ink);color:#fff}
.fg--w-tipcall .tc-call:disabled{cursor:default}
.fg--w-tipcall .tc-rule{margin:0;font-weight:800;color:var(--ink);text-align:center}
`;

const CALLS = ["left", "level", "right"] as const;
type Call = (typeof CALLS)[number];
const ARROW: Record<Call, string> = { left: "⬋", level: "⚖", right: "⬊" };

/** [8, -1] reads "8 − 1". */
const written = (terms: number[]): string => terms.map((n, i) => (i === 0 ? String(n) : n < 0 ? ` − ${-n}` : ` + ${n}`)).join("");
const total = (terms: number[]): number => terms.reduce((a, b) => a + b, 0);

/** Balance or Tilt: call every locked scale, then let go. The beams only move when the calls are all right. */
export function TipCallGame({ scene, outcome, onAnswer }: SceneRendererProps<TipData>) {
  useGameStyles("w-tipcall", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { scales, words, skin, ui } = scene;
  const [calls, setCalls] = useState<(Call | undefined)[]>(() => scales.map(() => undefined));
  const released = outcome === "correct";
  const ready = calls.every((c) => c !== undefined);

  const choose = (i: number, call: Call): void => {
    if (locked) return;
    const next = calls[i] === call ? undefined : call;
    setCalls(calls.map((c, k) => (k === i ? next : c)));
    announce(`${words.scale} ${i + 1}: ${next === undefined ? ui["undo"] : words[next]}`);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-tipcall">
      <p className="tc-rule">{words.rule}</p>
      <ol className="tc-list">
        {scales.map((s, i) => {
          const gap = total(s.left) - total(s.right);
          const tilt = !released || gap === 0 ? 0 : gap > 0 ? -5 : 5;
          return (
            <li key={s.id} className="tc-card" aria-label={`${words.scale} ${i + 1}: ${written(s.left)} = ${written(s.right)}`}>
              <div className="tc-scale" aria-hidden="true">
                <div className="tc-beam" style={{ transform: `rotate(${tilt}deg)` }}>
                  <span className="tc-pan">{written(s.left)}</span>
                  <span className="tc-pan">{written(s.right)}</span>
                </div>
                <span className="tc-foot">{released ? "▲" : "🔒"}</span>
              </div>
              <p className="tc-claim">
                <span>
                  {written(s.left)} = {written(s.right)}
                </span>
                {released ? (
                  <span className="tc-verdict">
                    {total(s.left)} | {total(s.right)} · {gap === 0 ? words.yes : words.no}
                  </span>
                ) : (
                  <span aria-hidden="true">?</span>
                )}
              </p>
              <div className="tc-calls" role="group" aria-label={`${words.scale} ${i + 1}`}>
                {CALLS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className="tc-call"
                    disabled={locked}
                    aria-pressed={calls[i] === c}
                    aria-label={`${words.scale} ${i + 1}: ${words[c]}`}
                    onClick={() => choose(i, c)}
                  >
                    <b aria-hidden="true">{ARROW[c]}</b>
                    <span aria-hidden="true">{words[c]}</span>
                  </button>
                ))}
              </div>
            </li>
          );
        })}
      </ol>
      <button type="button" className="fg-go" disabled={locked || !ready} onClick={() => send(calls.join(","))}>
        {words.go}
      </button>
      {region}
    </GameShell>
  );
}
