import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { CardGapGame as CardGapData } from "./types.js";

const CSS = `
.fg--w-cardgap .cg-creek{display:flex;flex-wrap:wrap;justify-content:center;row-gap:14px;width:min(96vw,520px);padding:.8rem .2rem;border-radius:22px;background:#cfeefc;border:4px solid var(--c1)}
.fg--w-cardgap .cg-unit{display:flex;align-items:center}
.fg--w-cardgap .cg-gap{display:flex;align-items:center;gap:2px}
.fg--w-cardgap .cg-plus{width:48px;min-width:48px;height:74px;padding:0;border-radius:12px;border:3px dashed transparent;background:none;color:#1f5f80;font-size:1.5rem;font-weight:900;cursor:pointer}
.fg--w-cardgap .cg-on{border-color:var(--c2);background:#fff}
.fg--w-cardgap .cg-card{display:grid;place-items:center;align-content:center;gap:4px;width:52px;height:74px;padding:0;box-sizing:border-box;border-radius:10px;border:3px solid var(--c1);background:#fff;color:var(--ink);font-size:1.7rem;font-weight:900;line-height:1;box-shadow:0 3px 0 rgba(0,0,0,.2)}
.fg--w-cardgap .cg-new{border-style:dashed;background:#fff7c2;cursor:pointer}
.fg--w-cardgap .cg-dots{display:grid;grid-template-columns:repeat(5,6px);grid-auto-rows:6px;gap:2px;min-height:14px}
.fg--w-cardgap .cg-dot{border-radius:50%;background:var(--ink)}
.fg--w-cardgap .cg-say{margin:0;color:var(--ink);font-weight:800;text-align:center}
.fg--w-cardgap .cg-pad{display:grid;grid-template-columns:repeat(6,52px);justify-content:center;gap:.4rem}
.fg--w-cardgap .cg-num{min-height:52px;border-radius:12px;border:3px solid var(--c1);background:#fff7c2;color:var(--ink);font-size:1.3rem;font-weight:900;cursor:pointer}
.fg--w-cardgap .cg-num:disabled{opacity:.45;cursor:default}
`;

type Added = { at: number; n: number };

/** Creek Card Gap: find where the row of number cards jumps, tap the + there and give the lost number. */
export function CardGapGame({ scene, outcome, onAnswer }: SceneRendererProps<CardGapData>) {
  useGameStyles("w-cardgap", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { cards, lost, ends, dots, max, words, skin, ui } = scene;
  // New cards, in the order they were given; `at` is the index of the card they sit before.
  const [added, setAdded] = useState<Added[]>([]);
  const [open, setOpen] = useState<number | null>(null);
  const full = added.length >= lost;

  const row = Array.from({ length: cards.length + 1 }, (_, i) => [
    ...added.filter((a) => a.at === i).map((a) => a.n),
    ...(i < cards.length ? [cards[i]!] : []),
  ]).flat();

  const gap = (at: number) => (
    <span className="cg-gap">
      {added.map((a, k) =>
        a.at !== at ? null : (
          <button
            key={k}
            type="button"
            className="cg-card cg-new"
            aria-label={`${words.newCard} ${String(a.n)}`}
            disabled={locked}
            onClick={() => {
              setAdded((old) => old.filter((_, i) => i !== k));
              setOpen(at);
            }}
          >
            {a.n}
          </button>
        ),
      )}
      {(ends || (at > 0 && at < cards.length)) && (
        <button
          type="button"
          className={`cg-plus${open === at ? " cg-on" : ""}`}
          aria-label={`${words.gap} ${String(ends ? at + 1 : at)}`}
          aria-pressed={open === at}
          disabled={locked}
          onClick={() => {
            setOpen(at);
            announce(full ? words.full : words.pickNumber);
          }}
        >
          ＋
        </button>
      )}
    </span>
  );

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-cardgap">
      <div className="cg-creek" role="group" aria-label={words.row}>
        {cards.map((n, i) => (
          <span key={n} className="cg-unit">
            {gap(i)}
            <span className="cg-card" role="img" aria-label={`${words.card} ${String(n)}`}>
              <span aria-hidden="true">{n}</span>
              {dots && (
                <span className="cg-dots" aria-hidden="true">
                  {Array.from({ length: n }, (_, k) => (
                    <span key={k} className="cg-dot" />
                  ))}
                </span>
              )}
            </span>
          </span>
        ))}
        <span className="cg-unit">{gap(cards.length)}</span>
      </div>
      <p className="cg-say">{full ? words.full : open === null ? words.pickGap : words.pickNumber}</p>
      <div className="cg-pad" role="group" aria-label={words.numbers}>
        {Array.from({ length: max + 1 }, (_, n) => (
          <button
            key={n}
            type="button"
            className="cg-num"
            aria-label={`${words.number} ${String(n)}`}
            disabled={locked || full || open === null}
            onClick={() => {
              const at = open!;
              setAdded((old) => [...old, { at, n }]);
              announce(`${words.newCard} ${String(n)}`);
            }}
          >
            {n}
          </button>
        ))}
      </div>
      <button type="button" className="fg-go" disabled={locked || !full} onClick={() => send(row.join("-"))}>
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
