import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { BottleCard } from "../../world-games/bottlestory.js";
import type { BottleStoryGame as BottleData } from "./types.js";

const CSS = `
.fg--w-bottlestory .bs-row{display:flex;flex-wrap:wrap;gap:.5rem;justify-content:center;align-items:stretch;list-style:none;margin:0;padding:0;min-height:128px}
.fg--w-bottlestory .bs-card{box-sizing:border-box;width:104px;min-height:124px;padding:.3rem;border-radius:16px;border:4px solid var(--c1);background:#fff;color:var(--ink);font-weight:900;font-size:1rem;line-height:1.2;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.2rem;cursor:pointer}
.fg--w-bottlestory .bs-card:disabled{cursor:default}
.fg--w-bottlestory .bs-card svg{width:64px;height:104px}
.fg--w-bottlestory .bs-spot{border-style:dashed;background:#e3f2fd;font-size:1.6rem}
.fg--w-bottlestory li{display:flex;flex-direction:column;align-items:center;gap:.2rem}
.fg--w-bottlestory .bs-end{min-height:1.2em;font-weight:800;font-size:.85rem;color:var(--ink)}
.fg--w-bottlestory .bs-how{margin:0;text-align:center;font-weight:800;color:var(--ink)}
.fg--w-bottlestory .fg-go{align-self:center}
`;

const WATER = "#29b6f6";

/** One bottle with `level` eighths of water; a full one is wet right up to the cork. */
function Bottle({ level, halfMark }: { level: number; halfMark: boolean }) {
  return (
    <svg viewBox="0 0 60 112" aria-hidden="true">
      {level > 0 ? <rect x="10" y={106 - level * 10} width="40" height={level * 10} fill={WATER} /> : null}
      {level === 8 ? <rect x="23" y="8" width="14" height="18" fill={WATER} /> : null}
      <path d="M22 8 V26 H10 V106 H50 V26 H38 V8" fill="none" stroke="#2e7d32" strokeWidth="4" strokeLinejoin="round" />
      <path d="M20 6 H40" stroke="#2e7d32" strokeWidth="6" strokeLinecap="round" />
      {halfMark ? <path d="M4 66 H56" stroke="#37474f" strokeWidth="2" strokeDasharray="5 4" /> : null}
    </svg>
  );
}

/** Bottle Story: tap or drag the jumbled picture and word cards into the order the story happens. */
export function BottleStoryGame({ scene, outcome, onAnswer }: SceneRendererProps<BottleData>) {
  useGameStyles("w-bottlestory", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { cards, halfMark, words, skin, ui } = scene;
  const [spots, setSpots] = useState<(string | null)[]>(() => cards.map(() => null));

  const cardOf = (id: string | null): BottleCard | undefined => cards.find((c) => c.id === id);
  const face = (c: BottleCard) => (c.level === undefined ? <span aria-hidden="true">{c.name}</span> : <Bottle level={c.level} halfMark={halfMark} />);

  const put = (id: string, at: number): void => {
    const card = cardOf(id);
    if (locked || card === undefined || at < 0) return;
    setSpots(spots.map((x, i) => (i === at ? id : x === id ? null : x)));
    announce(`${card.name}: ${words.place} ${at + 1}`);
  };
  const takeBack = (at: number): void => {
    setSpots(spots.map((x, i) => (i === at ? null : x)));
    announce(`${words.back}: ${cardOf(spots[at] ?? null)?.name ?? ""}`);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-bottlestory">
      <p className="bs-how">{words.how}</p>
      <div className="bs-row" role="group" aria-label={words.cards}>
        {cards
          .filter((c) => !spots.includes(c.id))
          .map((c) => (
            <button
              key={c.id}
              type="button"
              className="bs-card"
              aria-label={c.name}
              disabled={locked}
              draggable={!locked}
              onDragStart={(e) => e.dataTransfer.setData("text/plain", c.id)}
              onClick={() => put(c.id, spots.indexOf(null))}
            >
              {face(c)}
            </button>
          ))}
      </div>
      <ol className="bs-row" aria-label={words.strip}>
        {spots.map((id, i) => {
          const c = cardOf(id);
          return (
            <li
              key={i}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                put(e.dataTransfer.getData("text/plain"), i);
              }}
            >
              {c === undefined ? (
                <button type="button" className="bs-card bs-spot" aria-label={`${words.place} ${i + 1}`} disabled>
                  {i + 1}
                </button>
              ) : (
                <button
                  type="button"
                  className="bs-card"
                  aria-label={`${words.back} ${i + 1}: ${c.name}`}
                  disabled={locked}
                  draggable={!locked}
                  onDragStart={(e) => e.dataTransfer.setData("text/plain", c.id)}
                  onClick={() => takeBack(i)}
                >
                  {face(c)}
                </button>
              )}
              <span className="bs-end">{i === 0 ? words.first : i === spots.length - 1 ? words.last : ""}</span>
            </li>
          );
        })}
      </ol>
      <button type="button" className="fg-go" disabled={locked || spots.includes(null)} onClick={() => send(spots.join(","))}>
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
