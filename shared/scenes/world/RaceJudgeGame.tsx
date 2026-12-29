import { useState } from "react";
import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { judgeRace, NUMBER_CARDS, PLACE_CARDS } from "../../world-games/racejudge.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { RaceJudgeGame as RaceJudgeData } from "./types.js";

const CSS = `
.fg--w-racejudge .rj-race{display:flex;align-items:stretch;width:100%;border-radius:20px;overflow:hidden;border:4px solid var(--c1);background:linear-gradient(#e4f6ff,#a9dcf5)}
.fg--w-racejudge .rj-race--left{flex-direction:row-reverse}
.fg--w-racejudge .rj-water{flex:1;min-width:0;padding:4px 0}
.fg--w-racejudge .rj-lane{position:relative;height:58px}
.fg--w-racejudge .rj-lane + .rj-lane{border-top:3px dashed #fff}
.fg--w-racejudge .rj-swimmer{position:absolute;top:2px;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;line-height:1.1}
.fg--w-racejudge .rj-animal{font-size:2rem}
.fg--w-racejudge .rj-animal--right{transform:scaleX(-1)}
.fg--w-racejudge .rj-mark{font-size:1.1rem;min-height:1.2rem}
.fg--w-racejudge .rj-finish{display:flex;align-items:center;justify-content:center;width:44px;flex:0 0 44px;font-size:2rem;background:repeating-conic-gradient(#33424f 0 25%,#fff 0 50%) 0 0/16px 16px}
.fg--w-racejudge .rj-finish span{background:#fff;border-radius:8px;padding:2px}
.fg--w-racejudge .rj-boxes,.fg--w-racejudge .rj-cards{display:flex;flex-wrap:wrap;justify-content:center;gap:8px}
.fg--w-racejudge .rj-box{display:flex;flex-direction:column;align-items:center;gap:4px;min-height:80px;min-width:130px;padding:6px 10px;border-radius:14px;border:4px solid #b9c6d0;background:#fff;color:var(--ink);font-size:.9rem;font-weight:800;cursor:pointer}
.fg--w-racejudge .rj-box[aria-pressed="true"]{border-color:var(--ink);background:#fff6c9}
.fg--w-racejudge .rj-pic{display:flex;align-items:center;gap:4px;font-size:1.5rem;line-height:1}
.fg--w-racejudge .rj-pic--left{flex-direction:row-reverse}
.fg--w-racejudge .rj-slot{display:flex;justify-content:center;min-width:60px;font-size:1.3rem;font-weight:900}
.fg--w-racejudge .rj-slot--ribbon{align-items:flex-start;min-height:56px;padding:8px 6px 0;background:#ffd54a;clip-path:polygon(0 0,100% 0,100% 100%,50% 72%,0 100%)}
.fg--w-racejudge .rj-slot--tile{align-items:center;width:52px;min-width:52px;height:52px;border-radius:8px;border:3px dashed var(--ink);background:#fff}
.fg--w-racejudge .rj-ribbon,.fg--w-racejudge .rj-number{min-width:60px;color:var(--ink);font-weight:900;cursor:pointer}
.fg--w-racejudge .rj-ribbon{display:flex;flex-direction:column;align-items:center;min-height:66px;padding:6px 6px 16px;border:0;background:#ffd54a;clip-path:polygon(0 0,100% 0,100% 100%,50% 78%,0 100%);font-size:1.3rem}
.fg--w-racejudge .rj-ribbon:focus-visible{outline:3px solid var(--ink);outline-offset:-4px}
.fg--w-racejudge .rj-ribbon small{font-size:.75rem}
.fg--w-racejudge .rj-number{width:60px;height:60px;border-radius:8px;border:3px solid var(--c1);background:#fff;font-size:1.6rem}
.fg--w-racejudge .rj-ask{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px;font-weight:800;text-align:center}
.fg--w-racejudge .rj-hear{min-height:48px;padding:4px 18px;border-radius:999px;border:3px solid var(--c1);background:#fff;color:var(--ink);font-size:1.1rem;font-weight:800;cursor:pointer}
.fg--w-racejudge .rj-box:disabled,.fg--w-racejudge .rj-ribbon:disabled,.fg--w-racejudge .rj-number:disabled{cursor:default}
`;

/** Reads words aloud for children who cannot read yet; silent where the browser has no speech. */
function speak(text: string, lang: string): void {
  if (typeof window.speechSynthesis === "undefined" || typeof window.SpeechSynthesisUtterance === "undefined") return;
  const line = new window.SpeechSynthesisUtterance(text);
  line.lang = lang;
  line.rate = 0.85;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(line);
}

/** Creek race: the judge gives each marked swimmer a place ribbon or a number card, then says Done. */
export function RaceJudgeGame({ scene, outcome, onAnswer }: SceneRendererProps<RaceJudgeData>) {
  useGameStyles("w-racejudge", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { finish, lanes, swimmers, slots, words, cards, names, skin, ui, ariaLabel } = scene;
  const [filled, setFilled] = useState<string[]>(() => slots.map(() => ""));
  const [chosen, setChosen] = useState(0);

  const marksOf = (at: number): string => [...new Set(slots.filter((s) => s.at === at).map((s) => s.marker))].join("");

  const choose = (i: number) => {
    setChosen(i);
    speak(slots[i]!.say, words.lang);
  };

  const place = (card: string) => {
    const next = filled.map((c, i) => (i === chosen ? card : c));
    setFilled(next);
    const empty = next.indexOf("");
    if (empty >= 0) choose(empty);
    announce(`${String(chosen + 1)}: ${cards[card]!}.${empty >= 0 ? ` ${slots[empty]!.say}` : ""}`);
  };

  const rows = lanes ? swimmers.map((_, i) => [i]) : [swimmers.map((_, i) => i)];

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-racejudge">
      <div className={`rj-race rj-race--${finish}`}>
        <div className="rj-water" role="group" aria-label={words.water}>
          {rows.map((row, lane) => (
            <div key={lane} className="rj-lane">
              {row.map((i) => {
                const s = swimmers[i]!;
                const where = lanes ? `${words.lane} ${String(lane + 1)}` : `${words.swimmer} ${String(i + 1)}`;
                return (
                  <span key={s.animal} className="rj-swimmer" style={{ left: `${String(s.x)}%` }} role="img" aria-label={`${where}: ${s.animal} ${marksOf(i)}, ${String(s.x)} ${words.steps}`}>
                    <span className={`rj-animal rj-animal--${finish}`} aria-hidden="true">
                      {s.animal}
                    </span>
                    <span className="rj-mark" aria-hidden="true">
                      {marksOf(i)}
                    </span>
                  </span>
                );
              })}
            </div>
          ))}
        </div>
        <div className="rj-finish" role="img" aria-label={`${words.flag}. ${finish === "left" ? words.flagLeft : words.flagRight}`}>
          <span aria-hidden="true">🏁</span>
        </div>
      </div>
      <div className="rj-boxes" role="group" aria-label={words.boxes}>
        {slots.map((slot, i) => {
          const card = filled[i]!;
          const label = `${words[slot.ask]} ${slot.marker} ${swimmers[slot.at]!.animal}`;
          return (
            <button
              key={i}
              type="button"
              className="rj-box"
              aria-pressed={chosen === i}
              aria-label={`${String(i + 1)}. ${label}: ${card === "" ? words.empty : cards[card]!}`}
              disabled={locked}
              onClick={() => choose(i)}
            >
              {/* A place box is a ribbon under its swimmer; a number box is a tile ahead of or behind it, seen from the flag. */}
              {slot.ask === "place" ? (
                <span className="rj-pic" aria-hidden="true">
                  {slot.marker}
                  {swimmers[slot.at]!.animal}
                </span>
              ) : null}
              {slot.ask === "place" ? (
                <span className="rj-slot rj-slot--ribbon">{card === "" ? "?" : cards[card]}</span>
              ) : (
                <span className={`rj-pic rj-pic--${finish}`} aria-hidden="true">
                  {slot.ask === "behind" && <span className="rj-slot rj-slot--tile">{card === "" ? "?" : cards[card]}</span>}
                  <span>
                    {slot.marker}
                    {swimmers[slot.at]!.animal}
                  </span>
                  {slot.ask === "front" && <span className="rj-slot rj-slot--tile">{card === "" ? "?" : cards[card]}</span>}
                  <span>🏁</span>
                </span>
              )}
              <span>{words[slot.ask]}</span>
            </button>
          );
        })}
      </div>
      <div className="rj-ask">
        <button type="button" className="rj-hear" onClick={() => speak(`${ariaLabel} ${slots[chosen]!.say}`, words.lang)}>
          {"🔊 "}
          {words.hear}
        </button>
        <span>{slots[chosen]!.say}</span>
      </div>
      <div className="rj-cards" role="group" aria-label={words.ribbons}>
        {PLACE_CARDS.map((id) => (
          <button key={id} type="button" className="rj-ribbon" aria-label={`${words.ribbon} ${cards[id]!}`} disabled={locked} onClick={() => place(id)}>
            <span>{cards[id]}</span>
            {names[id] !== cards[id] && <small>{names[id]}</small>}
          </button>
        ))}
      </div>
      <div className="rj-cards" role="group" aria-label={words.numbers}>
        {NUMBER_CARDS.map((id) => (
          <button key={id} type="button" className="rj-number" aria-label={`${words.number} ${cards[id]!}`} disabled={locked} onClick={() => place(id)}>
            {cards[id]}
          </button>
        ))}
      </div>
      <button type="button" className="fg-go" disabled={locked || filled.includes("")} onClick={() => send(judgeRace(scene, filled))}>
        {ui["done"]}
      </button>
      {region}
    </GameShell>
  );
}
