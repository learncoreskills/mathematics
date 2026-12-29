import { useState, type DragEvent } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { SpotlightCard, SpotlightGame as SpotlightData } from "./types.js";

const CSS = `
.fg--w-spotlight .sl-line{display:grid;grid-template-columns:1fr 1fr 1fr;gap:.4rem;width:min(96vw,580px);align-items:stretch}
.fg--w-spotlight .sl-zone{display:flex;flex-direction:column;align-items:center;gap:.4rem;padding:.5rem .25rem;border-radius:18px;border:4px dashed var(--c1);background:#fff}
.fg--w-spotlight .sl-zone--n{border-style:solid;border-color:#f2b705;background:radial-gradient(ellipse at 50% 35%,#fff6b0 0,#ffe680 45%,#fff 80%);box-shadow:0 0 22px rgba(242,183,5,.6)}
.fg--w-spotlight .sl-head{margin:0;font-weight:900;color:var(--ink);text-align:center}
.fg--w-spotlight .sl-card{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.15rem;width:100%;max-width:150px;min-height:76px;padding:.3rem;border-radius:14px;border:3px solid var(--c1);background:#fff;color:var(--ink);font-weight:800;font-size:.85rem;text-align:center}
.fg--w-spotlight .sl-card span{font-size:2.1rem;line-height:1.1}
.fg--w-spotlight button.sl-card{cursor:grab}
.fg--w-spotlight .sl-card[aria-pressed="true"]{background:color-mix(in srgb,var(--c2) 40%,white);transform:translateY(-4px)}
.fg--w-spotlight .sl-pin{border-style:double;border-width:6px;background:color-mix(in srgb,var(--c1) 12%,white)}
.fg--w-spotlight .sl-drop{margin-top:auto;min-height:48px;width:100%;border-radius:999px;border:3px solid var(--c1);background:color-mix(in srgb,var(--c1) 12%,white);color:var(--ink);font-weight:800;cursor:pointer}
.fg--w-spotlight .sl-drop:disabled{opacity:.5}
.fg--w-spotlight .sl-hand{display:flex;flex-wrap:wrap;justify-content:center;gap:.5rem;min-height:84px;width:min(96vw,580px)}
.fg--w-spotlight .sl-hand .sl-card{width:120px}
`;

type Side = "b" | "n" | "l";

function Face({ card }: { card: SpotlightCard }) {
  return (
    <>
      <span aria-hidden="true">{card.emoji}</span>
      {card.name}
    </>
  );
}

/** Now Spotlight: lay each event of the day before, under, or after the light. Answer: a side per card, `,`-joined. */
export function SpotlightGame({ scene, outcome, onAnswer }: SceneRendererProps<SpotlightData>) {
  useGameStyles("w-spotlight", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [placed, setPlaced] = useState<Record<string, Side>>({});
  const [held, setHeld] = useState<string | null>(null);
  const { cards, now, pins, words, skin, ui } = scene;
  const heads: Record<Side, string> = { b: words.b, n: words.n, l: words.l };
  const drops: Record<Side, string> = { b: words.toB, n: words.toN, l: words.toL };
  const done = cards.every((c) => placed[c.id] !== undefined) && (now !== undefined ||Object.values(placed).includes("n"));

  const put = (side: Side, id: string | null): void => {
    const card = cards.find((c) => c.id === id);
    if (locked || card === undefined) return;
    const next = { ...placed };
    // Only one thing happens now: a second card under the light sends the first one back.
    if (side === "n") for (const c of cards) if (next[c.id] === "n") delete next[c.id];
    next[card.id] = side;
    setPlaced(next);
    setHeld(null);
    announce(`${card.name}: ${heads[side]}`);
  };

  const takeBack = (card: SpotlightCard): void => {
    const next = { ...placed };
    delete next[card.id];
    setPlaced(next);
    announce(`${words.back}: ${card.name}`);
  };

  const zone = (side: Side) => {
    const takes = side !== "n" || now === undefined;
    const pin = side === "n" ? undefined : pins?.[side];
    return (
      <div
        className={`sl-zone sl-zone--${side}`}
        role="group"
        aria-label={heads[side]}
        onDragOver={(e: DragEvent) => {
          if (takes) e.preventDefault();
        }}
        onDrop={(e: DragEvent) => {
          e.preventDefault();
          if (takes) put(side, held);
        }}
      >
        <p className="sl-head">
          {side === "n" ? "🔦 " : side === "b" ? "⬅️ " : ""}
          {heads[side]}
          {side === "l" ? " ➡️" : ""}
        </p>
        {pin !== undefined && (
          <div className="sl-card sl-pin">
            <Face card={pin} />
            <small>📌 {words.pinned}</small>
          </div>
        )}
        {side === "n" && now !== undefined && (
          <div className="sl-card">
            <Face card={now} />
          </div>
        )}
        {cards
          .filter((c) => placed[c.id] === side)
          .map((c) => (
            <button key={c.id} type="button" className="sl-card" disabled={locked} aria-label={`${words.back}: ${c.name}`} onClick={() => takeBack(c)}>
              <Face card={c} />
            </button>
          ))}
        {takes && (
          <button type="button" className="sl-drop" disabled={locked || held === null} aria-label={drops[side]} onClick={() => put(side, held)}>
            ⬇️
          </button>
        )}
      </div>
    );
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-spotlight">
      <div className="sl-line">
        {zone("b")}
        {zone("n")}
        {zone("l")}
      </div>
      <div className="sl-hand" role="group" aria-label={words.hand}>
        {cards
          .filter((c) => placed[c.id] === undefined)
          .map((c) => (
            <button
              key={c.id}
              type="button"
              className="sl-card"
              disabled={locked}
              draggable={!locked}
              aria-pressed={held === c.id}
              aria-label={c.name}
              onDragStart={(e: DragEvent) => {
                e.dataTransfer?.setData("text/plain", c.id);
                setHeld(c.id);
              }}
              onClick={() => {
                setHeld(c.id);
                announce(c.name);
              }}
            >
              <Face card={c} />
            </button>
          ))}
      </div>
      <button type="button" className="fg-go" disabled={locked || !done} onClick={() => send(cards.map((c) => placed[c.id]).join(","))}>
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
