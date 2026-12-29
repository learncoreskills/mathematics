import { useEffect, useRef, useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { HowLongGame as HowLongData } from "./types.js";

const CSS = `
.fg--w-howlong .hl-how{margin:0;color:var(--ink);font-weight:800;text-align:center}
.fg--w-howlong .hl-lanes{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.6rem;width:min(96vw,520px)}
.fg--w-howlong .hl-lane{display:flex;flex-direction:column;align-items:center;gap:.4rem}
.fg--w-howlong .hl-friend{font-size:2rem;line-height:1.2}
.fg--w-howlong .hl-track{position:relative;width:3rem;height:8rem;border:3px solid #9a6a2c;border-radius:12px;background:#fdf3dc;overflow:hidden}
.fg--w-howlong .hl-bar{position:absolute;left:0;right:0;bottom:0;background:var(--c2);animation:hl-grow linear both}
@keyframes hl-grow{from{height:0}}
.fg--w-howlong .hl-veil{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:#3b2f6b;font-size:1.6rem}
.fg--w-howlong .hl-card{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.15rem;min-width:6rem;min-height:5.4rem;padding:.3rem .4rem;border:3px solid var(--c1);border-radius:16px;background:#fff;color:var(--ink);font-weight:800;line-height:1.15;cursor:pointer}
.fg--w-howlong .hl-lane .hl-card{width:100%}
.fg--w-howlong .hl-card:disabled{cursor:default;opacity:.75}
.fg--w-howlong .hl-card[aria-pressed="true"]{background:color-mix(in srgb,var(--c2) 45%,white);outline:4px solid var(--c2)}
.fg--w-howlong .hl-pic{font-size:2.4rem;line-height:1.15}
.fg--w-howlong .hl-star{border-style:double;border-width:6px;cursor:default}
.fg--w-howlong .hl-sides{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.6rem;width:min(96vw,520px)}
.fg--w-howlong .hl-side{display:flex;flex-direction:column;align-items:center;gap:.3rem;padding:.4rem;border:4px solid #9a6a2c;border-radius:18px;background:#f3d9a4}
.fg--w-howlong .hl-drop{width:100%;min-height:56px;border:3px solid var(--c1);border-radius:12px;background:#fff;color:var(--ink);font-weight:900;cursor:pointer}
.fg--w-howlong .hl-in,.fg--w-howlong .hl-tray{display:flex;flex-wrap:wrap;justify-content:center;gap:.4rem;min-height:5.8rem}
.fg--w-howlong .hl-tray{width:min(96vw,520px);padding:.4rem;border:3px dashed #9a6a2c;border-radius:16px}
.fg--w-howlong .hl-btn{min-width:8rem;min-height:56px;border:3px solid var(--c1);border-radius:28px;background:#fff;color:var(--ink);font-weight:900;font-size:1.1rem;cursor:pointer}
`;

/** Milliseconds one unit of `run` takes on screen. */
const BEAT = 1100;

type Card = HowLongData["cards"][number];
type Side = HowLongData["sides"][number]["id"];
type Phase = "ready" | "running" | "done";

export function HowLongGame({ scene, outcome, onAnswer }: SceneRendererProps<HowLongData>) {
  useGameStyles("w-howlong", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { mode, cards, sides, star, words, skin, ui } = scene;
  const [phase, setPhase] = useState<Phase>("ready");
  const [chosen, setChosen] = useState<string | null>(null);
  const [placed, setPlaced] = useState<Record<string, Side>>({});
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const longest = Math.max(...cards.map((c) => c.run ?? 0));
  // Tier 2 plays the race only after the answer, so the child has to know the activities first.
  const answered = outcome !== "pending";
  const showing = mode === "watch" ? phase === "running" : mode === "think" && answered;

  const start = (): void => {
    if (locked) return;
    window.clearTimeout(timer.current);
    setPhase("running");
    announce(words.watching);
    timer.current = window.setTimeout(() => {
      setPhase("done");
      announce(words.hidden);
    }, longest * BEAT + 400);
  };

  const face = (card: Card, pressed: boolean, disabled: boolean, onClick: () => void) => (
    <button key={card.id} type="button" className="hl-card" aria-label={card.name} aria-pressed={pressed} disabled={disabled} onClick={onClick}>
      <span className="hl-pic" aria-hidden="true">
        {card.pic}
      </span>
      <span>{card.name}</span>
    </button>
  );

  const lanes = (
    <>
      <div className="hl-lanes">
        {cards.map((card) => (
          <div key={card.id} className="hl-lane" role="group" aria-label={`${words.lane} ${card.name}`}>
            <span className="hl-friend" aria-hidden="true">
              {card.friend}
            </span>
            {(mode === "watch" || answered) && (
              <div className="hl-track" aria-hidden="true">
                <div
                  className="hl-bar"
                  data-run={showing ? card.run : 0}
                  style={{ height: showing ? `${String((card.run ?? 0) * 30)}%` : "0%", animationDuration: `${String((card.run ?? 0) * BEAT)}ms` }}
                />
                {mode === "watch" && phase === "done" && <div className="hl-veil">🌙</div>}
              </div>
            )}
            {face(card, chosen === card.id, locked || (mode === "watch" && phase !== "done"), () => {
              setChosen(card.id);
              announce(card.name);
            })}
          </div>
        ))}
      </div>
      {mode === "watch" && (
        <button type="button" className="hl-btn" disabled={locked || phase === "running"} onClick={start}>
          <span aria-hidden="true">{phase === "ready" ? "▶ " : "↻ "}</span>
          {phase === "ready" ? words.go : words.again}
        </button>
      )}
      <p className="hl-how">{mode === "watch" && phase === "running" ? words.watching : words.which}</p>
      <button type="button" className="fg-go" disabled={locked || chosen === null} onClick={() => send(chosen!)}>
        {ui["go"]}
      </button>
    </>
  );

  const move = (card: Card, side: Side | null): void => {
    const next = { ...placed };
    if (side === null) delete next[card.id];
    else next[card.id] = side;
    setPlaced(next);
    setChosen(null);
    announce(`${words.moved} ${card.name}, ${sides.find((s) => s.id === side)?.name ?? words.tray}`);
  };
  const held = cards.find((c) => c.id === chosen);
  const sortFace = (card: Card) => face(card, chosen === card.id, locked, () => setChosen(card.id));

  const sorting = star && (
    <>
      <div className="hl-card hl-star" role="group" aria-label={`${words.star} ${star.name}`}>
        <span className="hl-pic" aria-hidden="true">
          ⭐ {star.pic}
        </span>
        <span>{star.name}</span>
      </div>
      <p className="hl-how">{held ? words.then : words.how}</p>
      <div className="hl-tray" role="group" aria-label={words.tray}>
        {cards.filter((c) => placed[c.id] === undefined).map(sortFace)}
        {held && placed[held.id] !== undefined && (
          <button type="button" className="hl-btn" disabled={locked} onClick={() => move(held, null)}>
            {words.tray}
          </button>
        )}
      </div>
      <div className="hl-sides">
        {sides.map((side) => (
          <div key={side.id} className="hl-side">
            <button type="button" className="hl-drop" disabled={locked} onClick={() => held && move(held, side.id)}>
              <span aria-hidden="true">{side.id === "short" ? "⚡ " : "🐢 "}</span>
              {side.name}
            </button>
            <div className="hl-in">{cards.filter((c) => placed[c.id] === side.id).map(sortFace)}</div>
          </div>
        ))}
      </div>
      <button type="button" className="fg-go" disabled={locked || cards.some((c) => placed[c.id] === undefined)} onClick={() => send(cards.map((c) => `${c.id}=${placed[c.id]!}`).join(","))}>
        {ui["go"]}
      </button>
    </>
  );

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-howlong">
      {mode === "sort" ? sorting : lanes}
      {region}
    </GameShell>
  );
}
