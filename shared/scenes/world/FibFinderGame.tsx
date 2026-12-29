import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { FibFinderGame as FibData } from "./types.js";

const CSS = `
.fg--w-fib .fb-graph{display:flex;gap:.6rem;justify-content:center;align-items:flex-end;width:min(94vw,520px);padding:.6rem;margin:0;list-style:none;border-radius:20px;background:#fff;border:4px solid var(--c1);color:var(--ink)}
.fg--w-fib .fb-col{display:flex;flex-direction:column;align-items:center;gap:.2rem;flex:1}
.fg--w-fib .fb-stack{display:flex;flex-direction:column-reverse;border-bottom:4px solid var(--ink);width:100%;align-items:center}
.fg--w-fib .fb-cell{height:30px;font-size:1.5rem;line-height:30px}
.fg--w-fib .fb-rows{flex-direction:column;align-items:stretch}
.fg--w-fib .fb-row{display:flex;align-items:center;gap:.4rem;border-bottom:2px dashed var(--c1)}
.fg--w-fib .fb-line{display:grid;grid-template-columns:repeat(10,1fr);flex:1;text-align:center;font-size:1.35rem}
.fg--w-fib .fb-axis{display:flex;flex-direction:column-reverse;border-bottom:4px solid transparent;margin-bottom:2.2rem}
.fg--w-fib .fb-tick{height:20px;font-size:.8rem;font-weight:800;line-height:20px;transform:translateY(10px)}
.fg--w-fib .fb-plot{position:relative;width:100%;border-bottom:4px solid var(--ink);background:repeating-linear-gradient(to top,transparent 0,transparent 19px,#c8c8d4 19px,#c8c8d4 20px)}
.fg--w-fib .fb-bar{position:absolute;bottom:0;left:22%;right:22%;background:var(--c1);border:2px solid var(--ink);border-bottom:0}
.fg--w-fib .fb-name{font-size:1.8rem;line-height:2.2rem;height:2.2rem}
.fg--w-fib .fb-suspects{display:flex;flex-direction:column;gap:.5rem;width:min(94vw,520px)}
.fg--w-fib .fb-suspect{display:flex;align-items:center;gap:.6rem;min-height:56px;padding:.35rem .8rem;border:3px solid var(--c1);border-radius:18px;background:#fff;color:var(--ink);font-weight:800;text-align:left;cursor:pointer}
.fg--w-fib .fb-face{font-size:2rem}
.fg--w-fib .fb-fix{display:flex;flex-direction:column;align-items:center;gap:.5rem;width:min(94vw,520px);padding:.5rem;border-radius:18px;background:#fff;color:var(--ink);border:3px dashed var(--c1);font-weight:800}
.fg--w-fib .fb-picks{display:flex;flex-wrap:wrap;gap:.4rem;justify-content:center}
.fg--w-fib .fb-pick{min-width:48px;min-height:48px;padding:.2rem .7rem;border:3px solid var(--c1);border-radius:14px;background:#fff;color:var(--ink);font-size:1.15rem;font-weight:800;cursor:pointer}
.fg--w-fib button[aria-pressed="true"]{background:color-mix(in srgb,var(--c2) 45%,white);border-color:var(--ink)}
`;

const fill = (text: string, vars: Record<string, string>): string => text.replace(/\[(\w+)\]/g, (_, key: string) => vars[key] ?? "");

/** Fib Detective: read the graph, catch the suspect whose claim is false, then say it the true way. */
export function FibFinderGame({ scene, outcome, onAnswer }: SceneRendererProps<FibData>) {
  useGameStyles("w-fib", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [caught, setCaught] = useState<number>();
  const [word, setWord] = useState<"more" | "fewer">();
  const [n, setN] = useState<number>();
  const { style, groups, max, claims, suspects, editWord, numbers, words, skin, ui } = scene;
  const chosenWord = editWord ? word : caught === undefined ? undefined : claims[caught]!.word;

  const names = (c: { a: number; b: number }) => ({ a: groups[c.a]!.name, b: groups[c.b]!.name });
  const sentence = (c: { a: number; b: number }, w: "more" | "fewer", num: string): string => fill(w === "more" ? words.more : words.fewer, { n: num, ...names(c) });
  const label = (g: (typeof groups)[number]): string => `${g.name}: ${g.count}`;

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-fib">
      {style === "rows" ? (
        <ul className="fb-graph fb-rows" aria-label={words.graph}>
          {groups.map((g) => (
            <li key={g.id} className="fb-row" aria-label={label(g)}>
              <span className="fb-name" aria-hidden="true">{g.emoji}</span>
              <span className="fb-line" aria-hidden="true">
                {Array.from({ length: g.count }, (_, i) => (
                  <span key={i}>{g.emoji}</span>
                ))}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <ul className="fb-graph" aria-label={words.graph}>
          {style === "bars" ? (
            <li className="fb-axis" aria-hidden="true">
              {Array.from({ length: max + 1 }, (_, i) => (
                <span key={i} className="fb-tick">{i}</span>
              ))}
            </li>
          ) : null}
          {groups.map((g) => (
            <li key={g.id} className="fb-col" aria-label={label(g)}>
              {style === "bars" ? (
                <div className="fb-plot" style={{ height: max * 20 }} aria-hidden="true">
                  <div className="fb-bar" style={{ height: g.count * 20 }} />
                </div>
              ) : (
                <div className="fb-stack" aria-hidden="true">
                  {Array.from({ length: g.count }, (_, i) => (
                    <span key={i} className="fb-cell">{g.emoji}</span>
                  ))}
                </div>
              )}
              <span className="fb-name" aria-hidden="true">{g.emoji}</span>
            </li>
          ))}
        </ul>
      )}
      <div className="fb-suspects" role="group" aria-label={words.suspects}>
        {claims.map((c, i) => (
          <button
            key={i}
            type="button"
            className="fb-suspect"
            aria-pressed={caught === i}
            disabled={locked}
            onClick={() => {
              setCaught(i);
              announce(`${words.catch} ${suspects[i]!.name}`);
            }}
          >
            <span className="fb-face" aria-hidden="true">{suspects[i]!.emoji}</span>
            <span>
              {suspects[i]!.name}: {sentence(c, c.word, String(c.n))}
            </span>
          </button>
        ))}
      </div>
      {caught === undefined ? null : (
        <div className="fb-fix">
          <span>{words.fix}</span>
          <span aria-live="polite">
            {chosenWord === undefined
              ? `${names(claims[caught]!).a} … ${names(claims[caught]!).b}`
              : sentence(claims[caught]!, chosenWord, n === undefined ? "?" : String(n))}
          </span>
          {editWord ? (
            <div className="fb-picks" role="group" aria-label={words.wordPick}>
              {(["more", "fewer"] as const).map((w) => (
                <button key={w} type="button" className="fb-pick" aria-pressed={word === w} disabled={locked} onClick={() => setWord(w)}>
                  {w === "more" ? words.sayMore : words.sayFewer}
                </button>
              ))}
            </div>
          ) : null}
          <div className="fb-picks" role="group" aria-label={words.numberPick}>
            {numbers.map((k) => (
              <button key={k} type="button" className="fb-pick" aria-pressed={n === k} disabled={locked} onClick={() => setN(k)}>
                {k}
              </button>
            ))}
          </div>
        </div>
      )}
      <button
        type="button"
        className="fg-go"
        disabled={locked || caught === undefined || n === undefined || chosenWord === undefined}
        onClick={() => send(`${caught}:${chosenWord}:${n}`)}
      >
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
