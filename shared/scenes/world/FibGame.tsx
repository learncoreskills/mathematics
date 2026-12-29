import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { FibGame as FibData } from "./types.js";

const CSS = `
.fg--w-fib .fb-puppet{font-size:3.6rem;line-height:1;margin:0;text-align:center}
.fg--w-fib .fb-how{margin:0;font-weight:800;color:var(--ink);text-align:center}
.fg--w-fib .fb-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:.7rem;width:min(94vw,560px)}
.fg--w-fib .fb-card{min-height:64px;display:flex;justify-content:center;align-items:flex-start;gap:.35rem;padding:.6rem .4rem;border:4px solid var(--c1);border-radius:18px 18px 18px 4px;background:#fff;color:var(--ink);font-size:1.7rem;font-weight:900;cursor:pointer}
.fg--w-fib .fb-card[aria-pressed="true"]{border-color:var(--c2);background:color-mix(in srgb,var(--c2) 22%,white);transform:translateY(-3px)}
.fg--w-fib .fb-tok{display:flex;flex-direction:column;align-items:center;min-width:1.1em}
.fg--w-fib .fb-hole{min-width:1.9em;border:3px dashed var(--ink);border-radius:10px;background:#fff}
.fg--w-fib .fb-dots{display:grid;grid-template-columns:repeat(5,7px);gap:2px;margin-top:.25rem}
.fg--w-fib .fb-dots i{width:7px;height:7px;border-radius:50%;background:var(--ink)}
.fg--w-fib .fb-dots i.fb-gone{background:#fff;border:1px solid var(--ink);opacity:.55}
.fg--w-fib .fb-numbers{display:flex;flex-wrap:wrap;justify-content:center;gap:.4rem;width:min(94vw,560px)}
.fg--w-fib .fb-num{width:48px;height:48px;border-radius:50%;border:3px solid var(--c1);background:#fff;color:var(--ink);font-size:1.25rem;font-weight:900;cursor:pointer}
.fg--w-fib .fb-num[aria-pressed="true"]{background:var(--c2)}
.fg--w-fib .fb-num:disabled{opacity:.4;cursor:default}
.fg--w-fib .fb-actions{display:flex;gap:.8rem;flex-wrap:wrap;justify-content:center}
.fg--w-fib .fb-undo{min-height:48px;padding:.3rem 1.2rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
`;

/** The counters under a number: a taken-away amount is shown as empty rings in the first number's counters. */
function dotsFor(tokens: string[], i: number): { full: number; gone: number } | undefined {
  if (!/^\d+$/.test(tokens[i]!) || tokens[i - 1] === "−") return undefined;
  const gone = tokens[i + 1] === "−" ? Number(tokens[i + 2]) : 0;
  return { full: Number(tokens[i]) - gone, gone };
}

/** Fib Finder: tap the puppet's false number sentence, then give the number that makes it true. */
export function FibGame({ scene, outcome, onAnswer }: SceneRendererProps<FibData>) {
  useGameStyles("w-fib", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [chosen, setChosen] = useState<number>();
  const [given, setGiven] = useState<number>();
  const { puppet, cards, max, dots, words, skin, ui } = scene;

  const choose = (i: number): void => {
    setChosen(chosen === i ? undefined : i);
    setGiven(undefined);
    const card = cards[i]!;
    if (chosen !== i) announce(card.tokens.map((t, at) => (at === card.fix ? "?" : t)).join(" "));
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-fib">
      <p className="fb-puppet" aria-hidden="true">
        {puppet}
      </p>
      <div className="fb-cards" role="group" aria-label={words.cards}>
        {cards.map((card, i) => (
          <button
            key={card.id}
            type="button"
            className="fb-card"
            disabled={locked}
            aria-pressed={chosen === i}
            aria-label={`${words.card} ${i + 1}: ${card.tokens.join(" ")}`}
            onClick={() => choose(i)}
          >
            {card.tokens.map((token, at) => {
              const hole = chosen === i && at === card.fix;
              // The popped-out number has no counters, and a take-away hole must not stay drawn as rings.
              const shown = chosen === i && (at === card.fix || (card.tokens[at + 1] === "−" && at + 2 === card.fix)) ? undefined : dotsFor(card.tokens, at);
              return (
                <span key={at} className="fb-tok" aria-hidden="true">
                  <span className={hole ? "fb-hole" : undefined}>{hole ? (given ?? "?") : token}</span>
                  {dots && shown ? (
                    <span className="fb-dots">
                      {Array.from({ length: shown.full + shown.gone }, (_, d) => (
                        <i key={d} className={d >= shown.full ? "fb-gone" : undefined} />
                      ))}
                    </span>
                  ) : null}
                </span>
              );
            })}
          </button>
        ))}
      </div>
      <p className="fb-how">{words.how}</p>
      <div className="fb-numbers" role="group" aria-label={words.numbers}>
        {Array.from({ length: max + 1 }, (_, n) => (
          <button
            key={n}
            type="button"
            className="fb-num"
            disabled={locked || chosen === undefined}
            aria-pressed={given === n}
            aria-label={`${words.number} ${n}`}
            onClick={() => {
              setGiven(n);
              announce(`${words.number} ${n}`);
            }}
          >
            {n}
          </button>
        ))}
      </div>
      <div className="fb-actions">
        <button
          type="button"
          className="fb-undo"
          disabled={locked || chosen === undefined}
          onClick={() => {
            if (given === undefined) setChosen(undefined);
            else setGiven(undefined);
          }}
        >
          {ui["undo"]}
        </button>
        <button type="button" className="fg-go" disabled={locked || chosen === undefined || given === undefined} onClick={() => send(`${chosen}:${given}`)}>
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
