import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { BridgeHopGame as BridgeData } from "./types.js";

const CSS = `
.fg--w-bridgehop .bh-card{display:flex;align-items:center;justify-content:center;gap:.6rem;margin:0;font-size:1.7rem;font-weight:800;color:var(--ink)}
.fg--w-bridgehop .bh-piers{display:flex;flex-direction:column;gap:.5rem;width:min(94vw,360px);padding:.6rem;border-radius:22px;background:#bfe6f5;border:4px solid var(--c1)}
.fg--w-bridgehop .bh-pier{display:grid;grid-template-columns:repeat(5,minmax(48px,1fr));gap:5px;padding:6px;border-radius:14px;background:#8a5a2b}
.fg--w-bridgehop .bh-stone{display:flex;flex-direction:column;align-items:center;justify-content:center;min-width:48px;min-height:56px;padding:0;border:3px solid #7d6a4a;border-radius:50%;background:#f3e3b8;color:#2b2112;font-size:1.25rem;font-weight:800;line-height:1.05;cursor:pointer}
.fg--w-bridgehop .bh-stone:disabled{cursor:default}
.fg--w-bridgehop .bh-gold{background:#ffd34d;border-color:#b8860b}
.fg--w-bridgehop .bh-h1{background:#a5e6c4;border-color:#2f8a5c}
.fg--w-bridgehop .bh-h2{background:#ffc7a4;border-color:#c0602a}
.fg--w-bridgehop .bh-start{border-style:dashed}
.fg--w-bridgehop .bh-crab{font-size:1.4rem;line-height:1;animation:fg-pop .3s ease}
.fg--w-bridgehop .bh-hops{display:flex;flex-wrap:wrap;justify-content:center;gap:.5rem;min-height:2.4rem;margin:0}
.fg--w-bridgehop .bh-chip{padding:.15rem .8rem;border-radius:999px;border:3px solid;font-size:1.3rem;font-weight:800;color:var(--ink);background:#fff}
.fg--w-bridgehop .bh-chip1{border-color:#2f8a5c}
.fg--w-bridgehop .bh-chip2{border-color:#c0602a}
.fg--w-bridgehop .bh-sum{margin:0;font-size:1.3rem;font-weight:800;color:var(--ink);text-align:center}
.fg--w-bridgehop .bh-row{display:flex;flex-wrap:wrap;justify-content:center;gap:.8rem}
.fg--w-bridgehop .bh-undo{min-width:66px;min-height:52px;border-radius:999px;border:4px solid var(--c1);background:#fff;color:var(--ink);font-size:1.1rem;font-weight:800;cursor:pointer}
.fg--w-bridgehop .bh-undo:disabled{opacity:.45;cursor:default}
`;

const PIERS = [
  [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
  [11, 12, 13, 14, 15, 16, 17, 18, 19, 20],
];

/** Bridge Hops: hop the crab to the ten stone, then hop the rest of the way, then check the landing stones. */
export function BridgeHopGame({ scene, outcome, onAnswer }: SceneRendererProps<BridgeData>) {
  useGameStyles("w-bridgehop", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { a, b, gold, blank, words, skin, ui } = scene;
  const [hops, setHops] = useState<number[]>([]);
  const here = hops[hops.length - 1] ?? a;
  const done = outcome === "correct";
  const gap = 10 - a;

  /** 0 for a stone the crab has not hopped over, else the number of the hop that went over it. */
  const hopOf = (n: number): number => {
    let from = a;
    for (const [i, to] of hops.entries()) {
      if (n > from && n <= to) return i + 1;
      from = to;
    }
    return 0;
  };
  const shows = (n: number): boolean => !blank || n <= 10 || done || hops.includes(n);

  const land = (n: number) => {
    const next = [...hops, n];
    setHops(next);
    announce(`${words.hop} +${String(n - here)}: ${words.stone} ${String(n)}`);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-bridgehop">
      <p className="bh-card" aria-hidden="true">
        🦀 {a} + {b}
      </p>
      <div className="bh-piers">
        {PIERS.map((pier, p) => (
          <div key={p} className="bh-pier" role="group" aria-label={`${words.pier} ${String(p + 1)}`}>
            {pier.map((n) => {
              const hop = hopOf(n);
              const cls = [
                "bh-stone",
                gold && n === 10 && hop === 0 ? "bh-gold" : "",
                hop === 1 ? "bh-h1" : hop === 2 ? "bh-h2" : "",
                n === a && here !== a ? "bh-start" : "",
              ]
                .filter((c) => c !== "")
                .join(" ");
              return (
                <button
                  key={n}
                  type="button"
                  className={cls}
                  aria-label={`${words.stone} ${String(n)}`}
                  aria-current={n === here}
                  disabled={locked || hops.length >= 2 || n <= here}
                  onClick={() => land(n)}
                >
                  {n === here && (
                    <span className="bh-crab" role="img" aria-label={words.here}>
                      🦀
                    </span>
                  )}
                  <span aria-hidden="true">{shows(n) ? n : ""}</span>
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <p className="bh-hops" aria-hidden="true">
        {hops.map((n, i) => (
          <span key={i} className={`bh-chip bh-chip${String(i + 1)}`}>
            +{n - (hops[i - 1] ?? a)}
          </span>
        ))}
      </p>
      {done && (
        <p className="bh-sum" role="status">
          {`${String(a)} + ${String(gap)} = 10, 10 + ${String(b - gap)} = ${String(a + b)}`}
        </p>
      )}
      <div className="bh-row">
        <button type="button" className="bh-undo" disabled={locked || hops.length === 0} onClick={() => setHops(hops.slice(0, -1))}>
          ↩️ {ui["undo"]}
        </button>
        <button type="button" className="fg-go" disabled={locked || hops.length === 0} onClick={() => send(hops.join(">"))}>
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
