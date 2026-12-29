import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import type { Money } from "../../world-games/coinShop.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import { Piece } from "./CoinShopGame.js";
import type { CoinPairsGame as CoinPairsData } from "./types.js";

const CSS = `
.fg--w-coinpairs .cp-row{display:flex;flex-wrap:wrap;gap:.5rem;justify-content:center;width:min(96vw,580px);padding:.6rem;border-radius:18px;border:4px solid var(--c1);background:#fff}
.fg--w-coinpairs .cp-toys{border-color:var(--c2);background:#fff6dc}
.fg--w-coinpairs .cp-card{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;width:100px;height:120px;padding:0;border-radius:16px;border:4px solid var(--c1);background:color-mix(in srgb,var(--c1) 28%,white);cursor:pointer;font-size:2.6rem;line-height:1}
.fg--w-coinpairs .cp-toys .cp-card{border-color:var(--c2);background:color-mix(in srgb,var(--c2) 28%,white)}
.fg--w-coinpairs .cp-row .cp-up{background:#fff;animation:fg-pop .25s ease}
.fg--w-coinpairs .cp-row .cp-done{border-color:#2e8b47;background:#e6f6e9}
.fg--w-coinpairs .cp-card:focus-visible{outline:4px solid var(--ink);outline-offset:2px}
.fg--w-coinpairs .cp-card:disabled{cursor:default}
.fg--w-coinpairs .cp-money{display:flex;justify-content:center;align-items:center;height:72px;transform:scale(.75)}
.fg--w-coinpairs .cp-money svg{flex:none}
.fg--w-coinpairs .cp-toy{font-size:2rem}
.fg--w-coinpairs .cp-tick{position:absolute;top:2px;right:4px;font-size:1.1rem}
.fg--w-coinpairs .cp-bar{display:flex;gap:1rem;justify-content:center;align-items:center;min-height:64px}
.fg--w-coinpairs .cp-bar button{min-width:96px;min-height:56px;font-size:1.3rem}
.fg--w-coinpairs .cp-back{border-radius:999px;border:4px solid var(--c1);background:#fff;color:var(--ink);cursor:pointer}
`;

/** Coin Memory: flip money and a toy, and say whether the toy's price picture shows that very money. */
export function CoinPairsGame({ scene, outcome, onAnswer }: SceneRendererProps<CoinPairsData>) {
  useGameStyles("w-coinpairs", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { coins, turns, tags, toys, sketch, words, skin, ui } = scene;
  const [paid, setPaid] = useState<string[]>([]);
  const [money, setMoney] = useState<string>();
  const [tag, setTag] = useState<string>();
  const ready = money !== undefined && tag !== undefined;

  const nameOf = (m: Money, grey: boolean): string => {
    const parts = [words[m.big ? "big" : "small"], ...(grey ? [] : [words[m.colour]]), ...(m.kind === "coin" ? [words[m.edge]] : []), words[m.emblem]];
    return `${words[m.kind]}: ${parts.join(", ")}`;
  };

  const claim = (): void => {
    if (money === undefined || tag === undefined) return;
    if (money !== tag) {
      send(`${money}~${tag}`);
      return;
    }
    const next = [...paid, money];
    setPaid(next);
    setMoney(undefined);
    setTag(undefined);
    announce(`${words.found}: ${next.length} / ${coins.length}`);
    if (next.length >= coins.length) send([...next].sort().join("+"));
  };

  const turnBack = (): void => {
    setMoney(undefined);
    setTag(undefined);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-coinpairs">
      <div className="cp-row" role="group" aria-label={words.moneyRow}>
        {coins.map((m, i) => {
          const done = paid.includes(m.id);
          const up = done || money === m.id;
          const label = `${words.moneyCard} ${i + 1}: ${up ? nameOf(m, false) : words.down}${done ? `, ${words.paid}` : ""}`;
          return (
            <button
              key={m.id}
              type="button"
              className={`cp-card${up ? " cp-up" : ""}${done ? " cp-done" : ""}`}
              aria-label={label}
              disabled={locked || done || money !== undefined}
              onClick={() => {
                setMoney(m.id);
                announce(nameOf(m, false));
              }}
            >
              {up ? (
                <span className="cp-money">
                  <Piece money={m} turn={turns[i]!} />
                </span>
              ) : (
                <span aria-hidden="true">👛</span>
              )}
              {done ? (
                <span className="cp-tick" aria-hidden="true">
                  ✅
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
      <div className="cp-bar">
        {ready ? (
          <>
            <button type="button" className="fg-go" disabled={locked} aria-label={words.same} onClick={claim}>
              <span aria-hidden="true">✅</span>
            </button>
            <button type="button" className="cp-back" disabled={locked} aria-label={words.turnBack} onClick={turnBack}>
              <span aria-hidden="true">🔄</span>
            </button>
          </>
        ) : (
          <span aria-hidden="true">👛 ➕ 🏷️</span>
        )}
      </div>
      <div className="cp-row cp-toys" role="group" aria-label={words.toyRow}>
        {tags.map((t, i) => {
          const done = paid.includes(t.id);
          const up = done || tag === t.id;
          const toy = toys[i]!;
          const shown = up ? `${toy.name}, ${words.price}: ${nameOf(t, sketch)}` : words.down;
          return (
            <button
              key={t.id}
              type="button"
              className={`cp-card${up ? " cp-up" : ""}${done ? " cp-done" : ""}`}
              aria-label={`${words.toyCard} ${i + 1}: ${shown}${done ? `, ${words.paid}` : ""}`}
              disabled={locked || done || tag !== undefined}
              onClick={() => {
                setTag(t.id);
                announce(`${toy.name}, ${words.price}: ${nameOf(t, sketch)}`);
              }}
            >
              {up ? (
                <>
                  <span className="cp-toy" aria-hidden="true">
                    {toy.emoji}
                  </span>
                  <span className="cp-money">
                    <Piece money={t} rubbing={sketch} />
                  </span>
                </>
              ) : (
                <span aria-hidden="true">🏷️</span>
              )}
              {done ? (
                <span className="cp-tick" aria-hidden="true">
                  ✅
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
      {region}
    </GameShell>
  );
}
