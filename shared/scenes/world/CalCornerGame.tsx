import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { CalCornerGame as CalCornerData } from "./types.js";

const CSS = `
.fg--w-calcorner .cc-wall{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:3px;width:min(96vw,560px);padding:.5rem .35rem .35rem;border:4px solid #a8743a;border-top-width:14px;border-radius:14px;background:#f3d9a4}
.fg--w-calcorner .cc-head{text-align:center;font-weight:900;font-size:.8rem;color:#4a2e0c;text-transform:capitalize}
.fg--w-calcorner .cc-cell{position:relative;display:flex;flex-direction:column;align-items:center;min-height:62px;padding:2px;border:2px solid #c99a4b;border-radius:8px;background:#fff;color:var(--ink);font:inherit}
.fg--w-calcorner button.cc-cell{cursor:pointer}
.fg--w-calcorner .cc-date{font-weight:800;font-size:.85rem}
.fg--w-calcorner .cc-pic{font-size:1.9rem;line-height:1.1}
.fg--w-calcorner .cc-cell[data-ring="true"]::after{content:"";position:absolute;inset:-3px;border:5px solid #d4261c;border-radius:50%;pointer-events:none}
.fg--w-calcorner .cc-how{margin:0;font-weight:800;color:var(--ink)}
.fg--w-calcorner .cc-cards{display:flex;flex-wrap:wrap;justify-content:center;gap:.5rem;width:min(96vw,560px)}
.fg--w-calcorner .cc-card{display:flex;flex-direction:column;align-items:center;gap:.3rem;flex:1 1 11rem;padding:.4rem;border:3px solid var(--c1);border-radius:14px;background:#fff;color:var(--ink)}
.fg--w-calcorner .cc-card p{margin:0;min-height:2.4em;text-align:center;font-weight:800}
.fg--w-calcorner .cc-big{font-size:2.4rem;line-height:1.1}
.fg--w-calcorner .cc-words{display:flex;flex-wrap:wrap;justify-content:center;gap:.3rem}
.fg--w-calcorner .cc-word{min-height:48px;min-width:48px;padding:.3rem .6rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:900;cursor:pointer}
.fg--w-calcorner .cc-word[aria-pressed="true"]{background:color-mix(in srgb,var(--c2) 55%,white);box-shadow:inset 0 0 0 3px var(--ink)}
`;

type Word = CalCornerData["choices"][number]["id"];
type Sticker = CalCornerData["stickers"][number];

/** Reads a word or sentence aloud for children who cannot read yet; silent where the browser has no speech. */
function speak(text: string, lang: string): void {
  if (typeof window.speechSynthesis === "undefined" || typeof window.SpeechSynthesisUtterance === "undefined") return;
  const line = new window.SpeechSynthesisUtterance(text);
  line.lang = lang;
  line.rate = 0.85;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(line);
}

/** Calendar Corner: name each sticker's day (and first ring today when the ring is missing), then check. */
export function CalCornerGame({ scene, outcome, onAnswer }: SceneRendererProps<CalCornerData>) {
  useGameStyles("w-calcorner", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { dates, heads, stickers, choices, words, skin, ui } = scene;
  const placing = scene.ring < 0;
  const [placed, setPlaced] = useState(-1);
  const [named, setNamed] = useState<Record<string, Word>>({});
  const ring = placing ? placed : scene.ring;
  const asked = stickers.filter((s) => s.clue === "");
  const ready = ring >= 0 && asked.every((s) => named[s.id] !== undefined);

  const say = (text: string): void => {
    speak(text, words.lang);
    announce(text);
  };
  const name = (sticker: Sticker, word: Word): void => {
    if (locked) return;
    setNamed({ ...named, [sticker.id]: word });
    say(sticker.says[word]);
  };
  const check = (): void => {
    const parts = asked.map((s) => `${s.id}=${named[s.id]!}`);
    send([...(placing ? [`ring=${String(ring)}`] : []), ...parts].join(","));
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-calcorner">
      {placing && <p className="cc-how">{words.tapDay}</p>}
      <div className="cc-wall" role="group" aria-label={words.calendar}>
        {heads.map((head) => (
          <span key={head} className="cc-head" title={head}>
            {head.slice(0, 3)}
          </span>
        ))}
        {dates.map((date, i) => {
          const sticker = stickers.find((s) => s.cell === i);
          const label = `${words.day} ${String(date)}${sticker ? ` ${sticker.name}` : ""}`;
          const inside = (
            <>
              <span className="cc-date" aria-hidden="true">
                {date}
              </span>
              {sticker && (
                <span className="cc-pic" aria-hidden="true">
                  {sticker.pic}
                </span>
              )}
            </>
          );
          return placing ? (
            <button
              key={date}
              type="button"
              className="cc-cell"
              data-ring={ring === i}
              aria-pressed={ring === i}
              aria-label={label}
              disabled={locked}
              onClick={() => {
                setPlaced(i);
                announce(`${words.ringed} ${label}`);
              }}
            >
              {inside}
            </button>
          ) : (
            <div key={date} className="cc-cell" data-ring={ring === i} role="img" aria-label={ring === i ? `${words.ringed} ${label}` : label}>
              {inside}
            </div>
          );
        })}
      </div>
      <p className="cc-how">{words.when}</p>
      <div className="cc-cards">
        {stickers.map((sticker) => {
          const word = named[sticker.id];
          const line = sticker.clue !== "" ? sticker.clue : word ? sticker.says[word] : sticker.name;
          return (
            <div key={sticker.id} className="cc-card" role="group" aria-label={sticker.name}>
              <span className="cc-big" aria-hidden="true">
                {sticker.pic}
              </span>
              <p>{line}</p>
              {sticker.clue !== "" ? (
                <button type="button" className="cc-word" aria-label={`${words.listen} ${sticker.clue}`} onClick={() => say(sticker.clue)}>
                  🔊
                </button>
              ) : (
                <div className="cc-words">
                  {choices.map((choice) => (
                    <button key={choice.id} type="button" className="cc-word" disabled={locked} aria-pressed={word === choice.id} onClick={() => name(sticker, choice.id)}>
                      {choice.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <button type="button" className="fg-go" disabled={locked || !ready} onClick={check}>
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
