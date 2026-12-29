import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { SunMoonGame as SunMoonData } from "./types.js";

const CSS = `
.fg--w-sunmoon .sm-how{margin:0;color:var(--ink);font-weight:800}
.fg--w-sunmoon .sm-baskets{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.6rem;width:min(96vw,560px)}
.fg--w-sunmoon .sm-basket{position:relative;display:flex;flex-direction:column;gap:.4rem;padding:.4rem;border:4px solid #c99a4b;border-radius:18px 18px 40px 40px;background:#f3d9a4}
.fg--w-sunmoon .sm-sky{display:flex;flex-direction:column;align-items:center;gap:.2rem;min-height:88px;padding:.3rem;border:3px solid var(--c1);border-radius:14px;background:#fff;color:var(--ink);font-weight:900;font-size:1.1rem;cursor:pointer}
.fg--w-sunmoon .sm-sky svg{width:100%;max-width:150px;height:auto;border-radius:10px}
.fg--w-sunmoon .sm-basket[data-ready="true"] .sm-sky{outline:4px dashed var(--c1);outline-offset:2px}
.fg--w-sunmoon .sm-cards{display:flex;flex-wrap:wrap;align-content:flex-start;justify-content:center;gap:.35rem;min-height:5.5rem}
.fg--w-sunmoon .sm-sky::after{content:"";position:absolute;inset:0}
.fg--w-sunmoon .sm-card{position:relative;z-index:1;display:flex;flex-direction:column;align-items:center;justify-content:center;width:6.6rem;min-height:5.2rem;padding:.25rem;border:3px solid var(--c1);border-radius:14px;background:#fff;color:var(--ink);font-weight:800;font-size:.85rem;line-height:1.15;cursor:pointer}
.fg--w-sunmoon .sm-card[aria-pressed="true"]{background:color-mix(in srgb,var(--c2) 45%,white);transform:scale(1.08)}
.fg--w-sunmoon .sm-pic{font-size:2.2rem;line-height:1.15}
`;

type Part = SunMoonData["baskets"][number]["id"];

const SKY: Record<Part, string> = { morning: "#bfe0fa", day: "#8fd0ff", midday: "#8fd0ff", evening: "#7a4f96", night: "#14224f" };

/** A basket's sky. Morning: a low sun going up, on the left. Evening: a low sun going down, on the right. */
function Sky({ part }: { part: Part }) {
  return (
    <svg viewBox="0 0 120 60" aria-hidden="true" data-sky={part}>
      <rect width="120" height="60" fill={SKY[part]} />
      {(part === "day" || part === "midday") && (
        <g stroke="#ffd23f" strokeWidth="3" strokeLinecap="round">
          <circle cx="60" cy="21" r="10" fill="#ffd23f" />
          <path d="M60 3v4M60 35v4M42 21h4M74 21h4M47 8l3 3M70 31l3 3M73 8l-3 3M50 31l-3 3" />
        </g>
      )}
      {part === "morning" && (
        <g>
          <circle cx="28" cy="44" r="14" fill="#ffd23f" />
          <path d="M28 25V7M21 14l7-8 7 8" stroke="#7a4a00" strokeWidth="4" fill="none" strokeLinecap="round" />
        </g>
      )}
      {part === "evening" && (
        <g>
          <circle cx="92" cy="44" r="14" fill="#ff6a36" />
          <path d="M92 7v18M85 18l7 8 7-8" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" />
        </g>
      )}
      {part === "night" && (
        <g fill="#fff6c4">
          <path d="M64 8a15 15 0 1 0 11 24 13 13 0 0 1-11-24z" />
          {[[18, 14], [34, 32], [94, 12], [106, 32], [86, 36]].map(([x, y]) => (
            <circle key={`${String(x)}-${String(y)}`} cx={x} cy={y} r="2" />
          ))}
        </g>
      )}
      <path d="M0 46q28-12 60 0t60-4v18H0z" fill={part === "night" ? "#6d5a3a" : "#e8b865"} />
    </svg>
  );
}

/** Reads a picture card aloud for children who cannot read yet; silent where the browser has no speech. */
function speak(text: string, lang: string): void {
  if (typeof window.speechSynthesis === "undefined" || typeof window.SpeechSynthesisUtterance === "undefined") return;
  const line = new window.SpeechSynthesisUtterance(text);
  line.lang = lang;
  line.rate = 0.85;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(line);
}

/** Sun Moon Sort: tap a picture, then tap the basket it belongs in. Move as often as you like, then check. */
export function SunMoonGame({ scene, outcome, onAnswer }: SceneRendererProps<SunMoonData>) {
  useGameStyles("w-sunmoon", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { cards, baskets, words, skin, ui } = scene;
  const [moves, setMoves] = useState<Record<string, Part>>({});
  const [held, setHeld] = useState<string | null>(null);
  const whereIs = (card: SunMoonData["cards"][number]): Part => moves[card.id] ?? card.at;

  const pickUp = (card: SunMoonData["cards"][number]): void => {
    if (locked) return;
    setHeld(held === card.id ? null : card.id);
    speak(card.text, words.lang);
    announce(card.text);
  };
  const putIn = (basket: SunMoonData["baskets"][number]): void => {
    if (locked) return;
    const card = cards.find((c) => c.id === held);
    if (!card) {
      speak(basket.name, words.lang);
      announce(words.how);
      return;
    }
    setMoves({ ...moves, [card.id]: basket.id });
    setHeld(null);
    announce(`${words.moved} ${card.text} ${basket.name}`);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-sunmoon">
      <p className="sm-how">{held === null ? words.how : words.then}</p>
      <div className="sm-baskets">
        {baskets.map((basket) => (
          <div key={basket.id} className="sm-basket" role="group" aria-label={`${words.basket} ${basket.name}`} data-ready={held !== null}>
            <button type="button" className="sm-sky" disabled={locked} aria-label={basket.name} onClick={() => putIn(basket)}>
              <Sky part={basket.id} />
              <span>{basket.name}</span>
            </button>
            <div className="sm-cards">
              {cards
                .filter((card) => whereIs(card) === basket.id)
                .map((card) => (
                  <button key={card.id} type="button" className="sm-card" disabled={locked} aria-label={card.text} aria-pressed={held === card.id} onClick={() => pickUp(card)}>
                    <span className="sm-pic" aria-hidden="true">
                      {card.pic}
                    </span>
                    <span>{card.text}</span>
                  </button>
                ))}
            </div>
          </div>
        ))}
      </div>
      <button
        type="button"
        className="fg-go"
        disabled={locked || Object.keys(moves).length === 0}
        onClick={() => send(cards.map((c) => `${c.id}=${whereIs(c)}`).join(","))}
      >
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
