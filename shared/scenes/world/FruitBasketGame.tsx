import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { FruitBasketGame as BasketData } from "./types.js";

const CSS = `
.fg--w-fruitbasket .fb-piles{display:flex;flex-wrap:wrap;justify-content:center;gap:.6rem;width:min(94vw,560px)}
.fg--w-fruitbasket .fb-pile{flex:1 1 150px;display:flex;flex-wrap:wrap;justify-content:center;align-content:center;gap:.4rem;min-height:74px;padding:.5rem;border-radius:20px;border:4px solid var(--c1);background:color-mix(in srgb,var(--c1) 16%,white)}
.fg--w-fruitbasket .fb-spot{width:100%;text-align:center;font-size:1.6rem;line-height:1}
.fg--w-fruitbasket .fb-fruit{width:56px;height:56px;border:0;border-radius:50%;background:#fff;font-size:2rem;line-height:1;cursor:pointer;box-shadow:0 4px 0 rgba(0,0,0,.18)}
.fg--w-fruitbasket .fb-fruit:disabled{cursor:default}
.fg--w-fruitbasket .fb-basket{display:flex;flex-direction:column;align-items:center;width:min(88vw,360px)}
.fg--w-fruitbasket .fb-in{display:flex;flex-wrap:wrap;justify-content:center;align-content:center;gap:.25rem;box-sizing:border-box;width:100%;min-height:92px;padding:.5rem;border:5px solid #9a6a35;border-radius:12px 12px 48px 48px;background:repeating-linear-gradient(45deg,#e6c58f,#e6c58f 8px,#d9b275 8px,#d9b275 16px);font-size:1.9rem;line-height:1.1}
.fg--w-fruitbasket .fb-cloth{align-self:stretch;display:flex;justify-content:center;align-items:center;min-height:72px;border-radius:40px 40px 14px 14px;background:repeating-linear-gradient(90deg,var(--c2),var(--c2) 18px,#fff 18px,#fff 36px);font-size:2rem;animation:fg-pop .3s ease}
.fg--w-fruitbasket .fb-row{display:flex;flex-wrap:wrap;justify-content:center;gap:.8rem}
.fg--w-fruitbasket .fb-btn{min-width:64px;min-height:56px;padding:.3rem 1.1rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-size:1.1rem;font-weight:800;cursor:pointer;box-shadow:0 4px 0 rgba(0,0,0,.2)}
.fg--w-fruitbasket .fb-num{font-size:2rem}
.fg--w-fruitbasket .fb-num[aria-pressed="true"]{background:var(--c2);transform:scale(1.12)}
.fg--w-fruitbasket .fb-btn:disabled{opacity:.45;cursor:default}
`;

function speak(text: string, lang: string): void {
  if (typeof window.speechSynthesis === "undefined" || typeof window.SpeechSynthesisUtterance === "undefined") return;
  const line = new window.SpeechSynthesisUtterance(text);
  line.lang = lang;
  line.rate = 0.85;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(line);
}

/** Fruit Basket Count: tap each fruit into the basket, one at a time, then choose how many are in it. */
export function FruitBasketGame({ scene, outcome, onAnswer }: SceneRendererProps<BasketData>) {
  useGameStyles("w-fruitbasket", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  // The fruit in the basket, in the order it went in: `<pile>-<place in pile>`.
  const [moved, setMoved] = useState<string[]>([]);
  const [chosen, setChosen] = useState<number | undefined>(undefined);
  const { piles, choices, counted, voice, cover, words, skin, ui } = scene;
  const total = counted.length;
  const full = moved.length === total;
  // The cloth comes off once the answer is in, so the child can check.
  const covered = outcome === "pending" && (cover === "always" || (cover === "end" && full));

  const put = (id: string, name: string): void => {
    const word = counted[moved.length]!;
    setMoved([...moved, id]);
    if (voice) speak(word, words.lang);
    announce(voice ? word : `${name} ${words.inside}`);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-fruitbasket">
      <div className="fb-piles">
        {piles.map((pile, p) => (
          <div key={pile.spot} className="fb-pile" role="group" aria-label={pile.spotName}>
            <span className="fb-spot" aria-hidden="true">
              {pile.spot === "tree" ? "🌳" : pile.spot === "grass" ? "🌿" : "🪵"}
            </span>
            {Array.from({ length: pile.count }, (_, i) => `${p}-${i}`)
              .filter((id) => !moved.includes(id))
              .map((id) => (
                <button key={id} type="button" className="fb-fruit" aria-label={`${words.put}: ${pile.name}`} disabled={locked} onClick={() => put(id, pile.name)}>
                  {pile.emoji}
                </button>
              ))}
          </div>
        ))}
      </div>
      <div className="fb-basket" role="group" aria-label={covered ? words.covered : words.basket}>
        {covered ? (
          <span key={`c${moved.length}`} className="fb-cloth" aria-hidden="true">
            🧺
          </span>
        ) : (
          <div className="fb-in">
            {moved.length === 0 ? <span aria-hidden="true">🧺</span> : null}
            {moved.map((id) => (
              <span key={id} aria-hidden="true">
                {piles[Number(id.split("-")[0])]!.emoji}
              </span>
            ))}
          </div>
        )}
      </div>
      {full ? (
        <>
          <p>{words.ask}</p>
          <div className="fb-row" role="group" aria-label={words.ask}>
            {choices.map((n) => (
              <button
                key={n}
                type="button"
                className="fb-btn fb-num"
                disabled={locked}
                aria-pressed={chosen === n}
                onClick={() => {
                  setChosen(n);
                  announce(`${n}`);
                }}
              >
                {n}
              </button>
            ))}
          </div>
        </>
      ) : null}
      <div className="fb-row">
        <button
          type="button"
          className="fb-btn"
          disabled={locked || moved.length === 0}
          onClick={() => {
            setMoved([]);
            setChosen(undefined);
          }}
        >
          {words.again}
        </button>
        {full ? (
          <button type="button" className="fg-go" disabled={locked || chosen === undefined} onClick={() => send(String(chosen))}>
            {ui["go"]}
          </button>
        ) : null}
      </div>
      {region}
    </GameShell>
  );
}
