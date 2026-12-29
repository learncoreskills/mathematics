import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { CROWN_MAX, judgeCrowns, type Crown, type Side } from "../../world-games/crownfix.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { CrownFixGame as CrownFixData } from "./types.js";

const CSS = `
.fg--w-crownfix .cf-rule{margin:0;padding:.3rem .9rem;border-radius:999px;background:#fff7c2;border:3px solid #c99a00;color:var(--ink);font-weight:900;text-align:center}
.fg--w-crownfix .cf-pond{display:flex;flex-wrap:wrap;justify-content:center;gap:10px;width:min(94vw,520px);padding:.7rem .4rem;border-radius:22px;background:#cfeefc;border:4px solid var(--c1)}
.fg--w-crownfix .cf-pair{display:flex;gap:6px;padding:6px;border-radius:40px;background:#bfe6b0;border:3px solid #3f8f4a}
.fg--w-crownfix .cf-frog{display:grid;justify-items:center;gap:2px;width:68px;min-height:118px;padding:4px 0;border-radius:30px;border:3px solid transparent;background:transparent;color:var(--ink);cursor:pointer}
.fg--w-crownfix .cf-frog[aria-pressed="true"]{border-color:#c99a00;background:#fff7c2}
.fg--w-crownfix .cf-crown{height:30px;font-size:1.7rem;line-height:30px}
.fg--w-crownfix .cf-face{font-size:2.1rem;line-height:1}
.fg--w-crownfix .cf-sign{min-width:48px;border-radius:10px;border:3px solid #8a5a2b;background:#f6dfb3;font-size:1.8rem;font-weight:900;line-height:1.3}
.fg--w-crownfix .cf-how{margin:0;color:var(--ink);font-weight:800;text-align:center}
.fg--w-crownfix .cf-path{display:flex;flex-wrap:wrap;justify-content:center;gap:3px;width:min(94vw,520px);margin:0;padding:0;list-style:none}
.fg--w-crownfix .cf-stone{display:grid;place-items:center;width:34px;height:34px;border-radius:50%;background:#d9d4cb;color:var(--ink);font-weight:900}
`;

/** Frog Crown Fix: tap a frog to give it its pair's crown, or tap the crowned frog to take the crown off. */
export function CrownFixGame({ scene, outcome, onAnswer }: SceneRendererProps<CrownFixData>) {
  useGameStyles("w-crownfix", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { pairs, goal, path, words, skin, ui } = scene;
  const [crowns, setCrowns] = useState<Crown[]>(() => pairs.map((p) => p.crown));

  const name = (i: number, side: Side) =>
    `${words.pair} ${String(i + 1)}, ${side === "a" ? words.left : words.rightFrog}: ${String(pairs[i]![side])}`;

  const tap = (i: number, side: Side) => {
    const off = crowns[i] === side;
    setCrowns((old) => old.map((c, k) => (k === i ? (off ? "none" : side) : c)));
    announce(`${off ? words.taken : words.given} ${name(i, side)}`);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-crownfix">
      <p className="cf-rule">{words.rule}</p>
      <div className="cf-pond" role="group" aria-label={words.pond}>
        {pairs.map((pair, i) => (
          <div key={i} className="cf-pair" role="group" aria-label={`${words.pair} ${String(i + 1)}`}>
            {(["a", "b"] as const).map((side) => (
              <button
                key={side}
                type="button"
                className="cf-frog"
                aria-label={crowns[i] === side ? `${name(i, side)}, ${words.crowned}` : name(i, side)}
                aria-pressed={crowns[i] === side}
                disabled={locked}
                onClick={() => tap(i, side)}
              >
                <span className="cf-crown" aria-hidden="true">
                  {crowns[i] === side ? "👑" : ""}
                </span>
                <span className="cf-face" aria-hidden="true">
                  🐸
                </span>
                <span className="cf-sign">{pair[side]}</span>
              </button>
            ))}
          </div>
        ))}
      </div>
      <p className="cf-how">{words.how}</p>
      {path && (
        <ol className="cf-path" aria-label={words.path}>
          {Array.from({ length: CROWN_MAX + 1 }, (_, n) => (
            <li key={n} className="cf-stone">
              {n}
            </li>
          ))}
        </ol>
      )}
      <button type="button" className="fg-go" disabled={locked} onClick={() => send(judgeCrowns(pairs, crowns, goal))}>
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
