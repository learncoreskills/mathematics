import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { EmptyBasketGame as EmptyBasketData } from "./types.js";

const CSS = `
.fg--w-emptybasket .eb-friend{display:flex;align-items:center;justify-content:center;gap:.6rem;min-height:72px;font-size:3rem;line-height:1}
.fg--w-emptybasket .eb-says{font-size:1.2rem;font-weight:800;color:var(--ink);background:#fff;border:3px solid var(--c2);border-radius:18px;padding:.4rem .8rem}
.fg--w-emptybasket .eb-basket{display:grid;grid-template-columns:repeat(5,56px);grid-auto-rows:56px;gap:.3rem;justify-content:center;width:min(94vw,340px);min-height:128px;align-content:center;padding:.6rem .4rem;border:6px solid #8d6a45;border-top-width:14px;border-radius:12px 12px 60px 60px;background:#f3dcb4}
.fg--w-emptybasket button.eb-fruit{width:56px;height:56px;padding:0;border:0;background:transparent;font-size:2.4rem;line-height:1;cursor:pointer}
.fg--w-emptybasket .eb-ask{font-size:2.6rem;font-weight:800;color:var(--ink);background:#fff;border:4px solid var(--c1);border-radius:16px;padding:0 1rem}
.fg--w-emptybasket .eb-stones{display:flex;flex-wrap:wrap;justify-content:center;gap:.5rem}
.fg--w-emptybasket button.eb-stone{display:flex;flex-direction:column;align-items:center;justify-content:center;min-width:60px;min-height:64px;border:3px solid var(--c1);border-radius:50% 50% 45% 45%;background:#fff;color:var(--ink);font-size:1.8rem;font-weight:800;cursor:pointer;box-shadow:0 5px 0 rgba(0,0,0,.2)}
.fg--w-emptybasket .eb-dots{display:flex;gap:3px;height:10px}
.fg--w-emptybasket .eb-dots i{width:9px;height:9px;border-radius:50%;background:var(--ink)}
.fg--w-emptybasket .eb-dots i.eb-nothing{background:transparent;border:2px dashed var(--ink)}
.fg--w-emptybasket button.eb-stone:disabled{opacity:.45;cursor:default}
.fg--w-emptybasket button.eb-stone.eb-chosen{background:#ffe27a;opacity:1}
`;

const EMOJI = { apple: "🍎", pear: "🍐", banana: "🍌" } as const;

/** Where each fruit lies: apples and pears take turns until one kind runs out. */
function lay(apples: number, pears: number): ("apple" | "pear")[] {
  const out: ("apple" | "pear")[] = [];
  for (let i = 0; i < Math.max(apples, pears); i++) {
    if (i < apples) out.push("apple");
    if (i < pears) out.push("pear");
  }
  return out;
}

/** Empty Basket: feed the hedgehog until it is full, then say how many are in the basket, 0 included. */
export function EmptyBasketGame({ scene, outcome, onAnswer }: SceneRendererProps<EmptyBasketData>) {
  useGameStyles("w-emptybasket", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { apples, pears, eats, ask, stones, dots, words, skin, ui } = scene;
  const [eaten, setEaten] = useState<number[]>([]);
  const [says, setSays] = useState<string | null>(null);
  const [chosen, setChosen] = useState<number | null>(null);
  const fed = eaten.length >= eats;
  const resting = apples === 0 ? words.none : fed ? words.full : words.hungry;

  const tap = (fruit: "apple" | "pear", i: number) => {
    let line: string;
    if (fruit === "pear") line = words.only;
    else if (fed) line = words.full;
    else {
      setEaten([...eaten, i]);
      line = eaten.length + 1 >= eats ? words.full : words.yum;
    }
    setSays(line);
    announce(line);
  };

  let applesSeen = 0;
  let pearsSeen = 0;

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-emptybasket">
      <div className="eb-friend">
        <span role="img" aria-label={words.hedgehog}>
          🦔
        </span>
        <span className="eb-says">
          <span aria-hidden="true">{fed ? "😴 " : "🍎 "}</span>
          {says ?? resting}
        </span>
      </div>
      <div className="eb-basket" role="group" aria-label={words.basket}>
        {lay(apples, pears).map((fruit, i) => {
          const nth = fruit === "apple" ? ++applesSeen : ++pearsSeen;
          if (eaten.includes(i)) return <span key={i} />;
          return (
            <button key={i} type="button" className="eb-fruit" aria-label={`${words[fruit]} ${String(nth)}`} disabled={locked} onClick={() => tap(fruit, i)}>
              <span aria-hidden="true">{EMOJI[fruit]}</span>
            </button>
          );
        })}
      </div>
      <div className="eb-ask" role="img" aria-label={`${words[ask]}?`}>
        {EMOJI[ask]} ?
      </div>
      <div className="eb-stones" role="group" aria-label={words.stones}>
        {stones.map((n) => (
          <button
            key={n}
            type="button"
            className={chosen === n ? "eb-stone eb-chosen" : "eb-stone"}
            aria-label={String(n)}
            disabled={locked || !fed}
            onClick={() => {
              setChosen(n);
              send(String(n));
            }}
          >
            {n}
            {dots ? (
              <span className="eb-dots" aria-hidden="true">
                {n === 0 ? <i className="eb-nothing" /> : Array.from({ length: n }, (_, i) => <i key={i} />)}
              </span>
            ) : null}
          </button>
        ))}
      </div>
      {region}
    </GameShell>
  );
}
