import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { CaravanGame as CaravanData } from "./types.js";

const CSS = `
.fg--w-caravan .cv-tip{margin:0;font-weight:800;color:var(--ink);background:#fff;border-radius:999px;padding:.3rem 1rem;text-align:center}
.fg--w-caravan .cv-path{list-style:none;margin:0;display:flex;flex-wrap:wrap;justify-content:center;gap:.4rem;width:min(94vw,560px);padding:.8rem .4rem;border-radius:16px;background:linear-gradient(#2b2f6b 0 38%,#e8b765 38%)}
.fg--w-caravan .cv-stop{display:flex;flex-direction:column;align-items:center;gap:.2rem;width:96px}
.fg--w-caravan .cv-box{box-sizing:border-box;width:96px;min-height:100px;flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.2rem;padding:.3rem;border:4px solid var(--c1);border-radius:14px;background:#fff;color:var(--ink);font-size:.8rem;font-weight:800;line-height:1.15;text-align:center}
.fg--w-caravan .cv-hidden{background:#f3d9a4;border-style:dotted}
.fg--w-caravan .cv-glow{background:#fff3b0;border-style:dashed;border-color:#b45309;box-shadow:0 0 14px 4px #ffe066}
.fg--w-caravan .cv-pic{font-size:2.1rem;line-height:1.1}
.fg--w-caravan .cv-camel{font-size:1.8rem;line-height:1;min-height:1.8rem}
.fg--w-caravan .cv-word{min-height:1.2rem;font-size:.85rem;font-weight:800;color:#3b2410}
.fg--w-caravan .cv-cards{display:flex;flex-wrap:wrap;justify-content:center;gap:.6rem}
.fg--w-caravan .cv-card{cursor:pointer;width:104px;min-height:104px;flex:none}
.fg--w-caravan .cv-card[aria-pressed="true"]{background:#fff3b0;transform:translateY(-4px);box-shadow:0 6px 0 rgba(0,0,0,.3)}
.fg--w-caravan .cv-card:disabled{cursor:default;opacity:1}
`;

/** Camel Caravan: tap a picture card to put it in the glowing stop, then check. */
export function CaravanGame({ scene, outcome, onAnswer }: SceneRendererProps<CaravanData>) {
  useGameStyles("w-caravan", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [placed, setPlaced] = useState<string | undefined>(undefined);
  const { stops, glow, cards, words, skin, ui } = scene;
  const chosen = cards.find((c) => c.id === placed);
  // the camel waits at the last picture it has seen
  const camel = stops.reduce((at, s, i) => (s.pic === undefined ? at : i), 0);

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-caravan">
      <p className="cv-tip">{chosen === undefined ? words.tip : words.check}</p>
      <ol className="cv-path" aria-label={words.path}>
        {stops.map((stop, i) => {
          const isGlow = i === glow;
          const pic = isGlow ? chosen?.pic : stop.pic;
          const label = isGlow ? (chosen?.label ?? words.glow) : (stop.label ?? words.hidden);
          return (
            <li key={stop.id} className="cv-stop">
              <span className="cv-camel" aria-hidden="true">
                {i === camel ? "🐪" : ""}
              </span>
              <div className={`cv-box${isGlow ? " cv-glow" : pic === undefined ? " cv-hidden" : ""}`}>
                <span className="cv-pic" aria-hidden="true">
                  {pic ?? (isGlow ? "❓" : "")}
                </span>
                <span>{label}</span>
              </div>
              <span className="cv-word">{stop.word}</span>
            </li>
          );
        })}
      </ol>
      <div className="cv-cards" role="group" aria-label={words.cards}>
        {cards.map((card) => (
          <button
            key={card.id}
            type="button"
            className="cv-box cv-card"
            disabled={locked}
            aria-pressed={placed === card.id}
            aria-label={card.label}
            onClick={() => {
              setPlaced(card.id);
              announce(`${words.glow}: ${card.label}`);
            }}
          >
            <span className="cv-pic" aria-hidden="true">
              {card.pic}
            </span>
            <span aria-hidden="true">{card.label}</span>
          </button>
        ))}
      </div>
      <button type="button" className="fg-go" disabled={locked || placed === undefined} onClick={() => placed !== undefined && send(placed)}>
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
