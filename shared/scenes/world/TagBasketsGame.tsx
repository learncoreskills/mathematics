import { useRef, useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { TagBasketsGame as TagBasketsData } from "./types.js";

const CSS = `
.fg--w-tagbaskets .tb-row{display:grid;grid-template-columns:1fr 1fr;gap:.7rem;width:min(96vw,520px)}
.fg--w-tagbaskets .tb-side{display:flex;flex-direction:column;align-items:center;gap:.4rem;min-width:0}
.fg--w-tagbaskets .tb-owner{margin:0;font-weight:800;color:var(--ink);font-size:1.1rem}
.fg--w-tagbaskets .tb-basket{display:grid;grid-template-columns:repeat(4,1fr);grid-template-rows:repeat(4,2.5rem);place-items:center;width:100%;box-sizing:border-box;padding:.4rem;background:#fff;border:4px solid var(--c1);border-bottom-width:12px;border-radius:14px 14px 36px 36px}
.fg--w-tagbaskets .tb-big{font-size:2rem;line-height:1}
.fg--w-tagbaskets .tb-mid{font-size:1.6rem;line-height:1}
.fg--w-tagbaskets .tb-small{font-size:1rem;line-height:1}
.fg--w-tagbaskets .tb-slot{width:100%;min-height:56px;border:3px dashed var(--c1);border-radius:14px;background:#fff;color:var(--ink);font-size:1.4rem;font-weight:800;cursor:pointer}
.fg--w-tagbaskets .tb-full{border-style:solid;background:color-mix(in srgb,var(--c2) 35%,white)}
.fg--w-tagbaskets .tb-cards{display:flex;flex-wrap:wrap;justify-content:center;gap:.7rem}
.fg--w-tagbaskets .tb-card{min-width:92px;min-height:56px;padding:.3rem 1rem;border:4px solid var(--c1);border-radius:14px;background:#fff;color:var(--ink);font-size:1.4rem;font-weight:800;cursor:grab;touch-action:none;box-shadow:0 5px 0 rgba(0,0,0,.22)}
.fg--w-tagbaskets .tb-card[aria-pressed="true"]{background:var(--c2);transform:translateY(-4px)}
`;

/** Says a word card aloud for early readers, where the browser can. */
function say(text: string, lang: string): void {
  if (typeof window.speechSynthesis === "undefined" || typeof SpeechSynthesisUtterance === "undefined") return;
  const line = new SpeechSynthesisUtterance(text);
  line.lang = lang;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(line);
}

/** Tag the baskets: drag (or tap, then tap) a word card onto each basket. A card can be used on both. */
export function TagBasketsGame({ scene, outcome, onAnswer }: SceneRendererProps<TagBasketsData>) {
  useGameStyles("w-tagbaskets", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { baskets, cards, words, skin, ui } = scene;
  const [held, setHeld] = useState("");
  const [placed, setPlaced] = useState<string[]>(() => baskets.map(() => ""));
  const start = useRef<[number, number]>([0, 0]);
  const dragged = useRef(false);
  const nameOf = (id: string): string => cards.find((c) => c.id === id)?.name ?? "";

  const put = (i: number, id: string): void => {
    setPlaced((now) => now.map((w, k) => (k === i ? id : w)));
    setHeld("");
    announce(`${baskets[i]!.owner}: ${id === "" ? words.empty : nameOf(id)}`);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-tagbaskets">
      <div className="tb-row">
        {baskets.map((basket, i) => (
          <div key={basket.face} className="tb-side" data-basket={i}>
            <p className="tb-owner">
              <span aria-hidden="true">{basket.face} </span>
              {basket.owner}
            </p>
            {/* Tapping the basket drops the held card too; keyboard players use the slot button below. */}
            <div
              className="tb-basket"
              role="group"
              aria-label={basket.owner}
              onClick={() => {
                if (!locked && held !== "") put(i, held);
              }}
            >
              {basket.cells.map((cell) => (
                <span
                  key={cell}
                  className={`tb-${basket.size}`}
                  role="img"
                  aria-label={words.piece}
                  style={{ gridColumn: (cell % 4) + 1, gridRow: Math.floor(cell / 4) + 1 }}
                >
                  🧩
                </span>
              ))}
            </div>
            <button
              type="button"
              className={`tb-slot${placed[i] === "" ? "" : " tb-full"}`}
              disabled={locked}
              aria-label={`${basket.owner}: ${placed[i] === "" ? words.empty : nameOf(placed[i]!)}`}
              onClick={() => put(i, held)}
            >
              {placed[i] === "" ? "?" : nameOf(placed[i]!)}
            </button>
          </div>
        ))}
      </div>
      <div className="tb-cards" role="group" aria-label={words.cards}>
        {cards.map((card) => (
          <button
            key={card.id}
            type="button"
            className="tb-card"
            disabled={locked}
            aria-pressed={held === card.id}
            onPointerDown={(e) => {
              dragged.current = false;
              start.current = [e.clientX, e.clientY];
              e.currentTarget.setPointerCapture?.(e.pointerId);
            }}
            onPointerUp={(e) => {
              if (Math.hypot(e.clientX - start.current[0], e.clientY - start.current[1]) < 12) return;
              dragged.current = true;
              const side = document.elementFromPoint?.(e.clientX, e.clientY)?.closest("[data-basket]");
              if (side) put(Number(side.getAttribute("data-basket")), card.id);
            }}
            onClick={(e) => {
              // A drag ends with a click too; a keyboard click (detail 0) always counts.
              if (dragged.current && e.detail !== 0) return;
              setHeld(card.id);
              say(card.name, words.lang);
              announce(card.name);
            }}
          >
            {card.name}
          </button>
        ))}
      </div>
      <button type="button" className="fg-go" disabled={locked || placed.includes("")} onClick={() => send(placed.join(","))}>
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
