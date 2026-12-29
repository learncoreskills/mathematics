import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { EVEN_CELLS, EVEN_MAX } from "../../world-games/evenup.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { EvenUpGame as EvenUpData } from "./types.js";

const CSS = `
.fg--w-evenup .eu-say{display:flex;flex-wrap:wrap;justify-content:center;gap:.6rem}
.fg--w-evenup .eu-card{min-height:56px;padding:.3rem 1rem;border:4px solid var(--c1);border-radius:18px 18px 18px 4px;background:#fff;color:var(--ink);font-size:1.2rem;font-weight:800;cursor:pointer}
.fg--w-evenup .eu-card[aria-pressed="true"]{background:var(--c2);box-shadow:0 0 0 4px var(--ink)}
.fg--w-evenup .eu-pile{width:min(96vw,420px);align-self:center;box-sizing:border-box;padding:.4rem;background:#fff;border:4px solid var(--c1);border-radius:16px}
.fg--w-evenup .eu-owner{margin:0 0 .2rem;font-weight:800;color:var(--ink);font-size:1.1rem}
.fg--w-evenup .eu-grid{display:grid;grid-template-columns:repeat(5,1fr);grid-auto-rows:50px;min-height:100px;place-items:center}
.fg--w-evenup .eu-scatter{grid-template-columns:repeat(6,1fr);grid-template-rows:repeat(3,50px)}
.fg--w-evenup .eu-piece{width:48px;height:48px;padding:0;border:0;background:none;display:grid;place-items:center;line-height:1}
.fg--w-evenup button.eu-piece:not(:disabled){cursor:pointer}
.fg--w-evenup .eu-big{font-size:2.5rem}
.fg--w-evenup .eu-mid{font-size:1.9rem}
.fg--w-evenup .eu-small{font-size:1.2rem}
.fg--w-evenup .eu-row{display:flex;flex-wrap:wrap;justify-content:center;gap:.6rem}
.fg--w-evenup .eu-tool{min-height:52px;padding:.3rem 1rem;border:4px dashed var(--c1);border-radius:14px;background:#fff;color:var(--ink);font-size:1.1rem;font-weight:800;cursor:pointer}
.fg--w-evenup .eu-tool:disabled,.fg--w-evenup .eu-card:disabled{cursor:default;opacity:.6}
`;

/** Says a sentence aloud for early readers, where the browser can. */
function say(text: string, lang: string): void {
  if (typeof window.speechSynthesis === "undefined" || typeof SpeechSynthesisUtterance === "undefined") return;
  const line = new SpeechSynthesisUtterance(text);
  line.lang = lang;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(line);
}

/** Even up the pieces: say who has more, then tap pieces (give them across, or use the box) until both piles match. */
export function EvenUpGame({ scene, outcome, onAnswer }: SceneRendererProps<EvenUpData>) {
  useGameStyles("w-evenup", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { mode, scattered, sides, cards, words, skin, ui } = scene;
  const [word, setWord] = useState("");
  const [piles, setPiles] = useState(() => sides.map((s) => s.pieces));
  const [moved, setMoved] = useState(false);
  const meAt = sides.findIndex((s) => s.who === "me");
  const idle = locked || word === "";

  const freeCell = (pile: { cell: number }[]): number => {
    const used = new Set(pile.map((p) => p.cell));
    let cell = 0;
    while (cell < EVEN_CELLS && used.has(cell)) cell++;
    return cell;
  };

  /** Tap a piece: give it to the other pile, or (tiers with a box) put it back in the box. */
  const take = (side: number, at: number): void => {
    const piece = piles[side]![at]!;
    setPiles(
      piles.map((pile, i) => {
        if (i === side) return pile.filter((_, k) => k !== at);
        return mode === "give" ? [...pile, { size: piece.size, cell: freeCell(pile) }] : pile;
      }),
    );
    setMoved(true);
    announce(`${sides[side]!.name}: ${words.piece}`);
  };

  const add = (): void => {
    setPiles(piles.map((pile, i) => (i === meAt ? [...pile, { size: "mid", cell: freeCell(pile) }] : pile)));
    setMoved(true);
    announce(words.add);
  };

  const reset = (): void => {
    setPiles(sides.map((s) => s.pieces));
    setMoved(false);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-evenup">
      {/* The sentence is about the start, so it stays put once a piece has moved. */}
      <div className="eu-say" role="group" aria-label={words.say}>
        {cards.map((card) => (
          <button
            key={card.id}
            type="button"
            className="eu-card"
            disabled={locked || moved}
            aria-pressed={word === card.id}
            onClick={() => {
              setWord(card.id);
              say(card.name, words.lang);
              announce(card.name);
            }}
          >
            {card.name}
          </button>
        ))}
      </div>
      {sides.map((side, i) => (
        <div key={side.who} className="eu-pile" role="group" aria-label={side.name} data-who={side.who}>
          <p className="eu-owner">
            <span aria-hidden="true">{side.face} </span>
            {side.name}
          </p>
          <div className={`eu-grid${scattered ? " eu-scatter" : ""}`}>
            {piles[i]!.map((piece, at) => {
              const label = `${side.name}: ${words.piece} ${String(at + 1)}`;
              const style = scattered ? { gridColumn: (piece.cell % 6) + 1, gridRow: Math.floor(piece.cell / 6) + 1 } : undefined;
              const look = `eu-piece eu-${piece.size}`;
              const key = scattered ? piece.cell : at;
              return mode === "give" || side.who === "me" ? (
                <button key={key} type="button" className={look} style={style} disabled={idle} aria-label={label} onClick={() => take(i, at)}>
                  🧩
                </button>
              ) : (
                <span key={key} className={look} style={style} role="img" aria-label={label}>
                  🧩
                </span>
              );
            })}
          </div>
        </div>
      ))}
      <div className="eu-row">
        {mode === "box" && (
          <button type="button" className="eu-tool" disabled={idle || piles[meAt]!.length >= EVEN_MAX} aria-label={words.add} onClick={add}>
            📦 {words.add}
          </button>
        )}
        <button type="button" className="eu-tool" disabled={locked || !moved} onClick={reset}>
          {ui["undo"]}
        </button>
      </div>
      <button
        type="button"
        className="fg-go"
        disabled={idle}
        onClick={() => send(`${word}:${String(piles[meAt]!.length)},${String(piles[1 - meAt]!.length)}`)}
      >
        {words.done}
      </button>
      {region}
    </GameShell>
  );
}
