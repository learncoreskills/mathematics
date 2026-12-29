import { useRef, useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { FactCratesGame as FactCratesData } from "./types.js";

const CSS = `
.fg--w-factcrates .fc-how{margin:0;font-weight:700;color:var(--ink);text-align:center}
.fg--w-factcrates .fc-belt{box-sizing:border-box;display:flex;align-items:center;gap:8px;width:min(96vw,420px);min-height:104px;margin:10px auto 0;padding:10px;overflow:hidden;border-bottom:12px dotted #3b3f46;border-radius:14px;background:#c9ced6}
.fg--w-factcrates .fc-card{flex:none;box-sizing:border-box;min-width:70px;padding:8px;border:3px solid #7a4a12;border-radius:10px;background:#fff;color:#1d1208;text-align:center;font-size:1.2rem;font-weight:900;white-space:nowrap;animation:fc-slide .4s ease-out}
.fg--w-factcrates .fc-card--front{min-width:132px;border:5px solid var(--c2);font-size:2rem}
.fg--w-factcrates .fc-shells{display:flex;justify-content:center;align-items:center;gap:8px;min-height:1.6em;font-size:1.1rem}
.fg--w-factcrates .fc-group{display:flex;justify-content:center;gap:2px;min-width:1.4em;min-height:1.4em;padding:2px;border:2px dashed #7a4a12;border-radius:8px}
.fg--w-factcrates .fc-shell{position:relative}
.fg--w-factcrates .fc-shell--gone{opacity:.75}
.fg--w-factcrates .fc-shell--gone::after{content:"✕";position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#b00020;font-size:1.5rem;font-weight:900}
.fg--w-factcrates .fc-crates{box-sizing:border-box;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;width:min(96vw,420px);margin:12px auto}
.fg--w-factcrates .fc-crate{display:flex;flex-direction:column;gap:6px;padding:6px;border:4px solid #7a4a12;border-top:0;border-radius:4px 4px 14px 14px;background:#e8b96f}
.fg--w-factcrates .fc-put{min-height:56px;border:3px solid #7a4a12;border-radius:10px;background:#fff3d6;color:#1d1208;font-size:1.6rem;font-weight:900;white-space:nowrap;cursor:pointer}
.fg--w-factcrates .fc-in{min-height:48px;border:2px solid var(--c1);border-radius:8px;background:#fff;color:#1d1208;font-size:1.1rem;font-weight:800;white-space:nowrap;cursor:pointer}
.fg--w-factcrates .fc-put:disabled,.fg--w-factcrates .fc-in:disabled{cursor:default}
.fg--w-factcrates .fc-go{display:block;margin:0 auto}
@keyframes fc-slide{from{transform:translateX(30px)}}
@media (prefers-reduced-motion:reduce){.fg--w-factcrates .fc-card{animation:none}}
`;

/** What a crate or card label is worth: "3", "2 + 1" or "4 − 1". */
function worth(label: string): number {
  const [a = "", sign, b = ""] = label.split(" ");
  if (sign === undefined) return Number(a);
  return sign === "+" ? Number(a) + Number(b) : Number(a) - Number(b);
}

/** Fact Crates: fact cards ride a belt and the child puts each one into the crate with the same answer. */
export function FactCratesGame({ scene, outcome, onAnswer }: SceneRendererProps<FactCratesData>) {
  useGameStyles("w-factcrates", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { cards, crates, words, skin, ui } = scene;
  /** The crate each card is in, or null while it is still on the belt. */
  const [homes, setHomes] = useState<(number | null)[]>(() => cards.map(() => null));
  const belt = useRef<HTMLDivElement>(null);

  const waiting = cards.map((_, i) => i).filter((i) => homes[i] === null);
  const front = waiting[0];

  /** What a card is called aloud: the fact, plus what its shells do. */
  const spoken = (i: number): string => {
    const { text, shells } = cards[i]!;
    const [a, b] = shells;
    if (a === undefined || b === undefined) return text;
    const change = text.includes("+") ? ` ${words.and} ${String(b)}` : `, ${words.crossed}: ${String(b)}`;
    return `${text}. ${words.shells}: ${String(a)}${change}`;
  };

  /** A group of shells; the last `gone` of them are crossed out. */
  const group = (count: number, gone: number) => (
    <span className="fc-group">
      {Array.from({ length: count }, (_, n) => (
        <span key={n} className={`fc-shell${n >= count - gone ? " fc-shell--gone" : ""}`}>
          🐚
        </span>
      ))}
    </span>
  );

  /** The whole fact in shells: two groups that join, or one group with some crossed out. */
  const picture = (text: string, [a, b]: number[]) =>
    a === undefined || b === undefined ? null : (
      <span className="fc-shells" aria-hidden="true">
        {text.includes("+") ? (
          <>
            {group(a, 0)}
            <span>+</span>
            {group(b, 0)}
          </>
        ) : (
          group(a, b)
        )}
      </span>
    );

  const put = (k: number): void => {
    if (locked || front === undefined) return;
    setHomes(homes.map((home, i) => (i === front ? k : home)));
    const next = waiting[1];
    announce(`${cards[front]!.text}, ${words.crate} ${crates[k]!}.${next === undefined ? "" : ` ${words.front}: ${spoken(next)}`}`);
  };

  const takeBack = (i: number): void => {
    if (locked) return;
    setHomes(homes.map((home, at) => (at === i ? null : home)));
    announce(`${words.belt}: ${cards[i]!.text}`);
    belt.current?.focus();
  };

  const check = (): void => {
    if (front !== undefined) return;
    // The first wrong card, as "card:crate", so the reason can speak about that one.
    const wrong = homes.findIndex((home, i) => home === null || worth(crates[home]!) !== worth(cards[i]!.text));
    send(wrong < 0 ? homes.join(" ") : `${String(wrong)}:${String(homes[wrong])}`);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-factcrates">
      <p className="fc-how">{words.how}</p>
      <div className="fc-belt" role="group" aria-label={words.belt} tabIndex={-1} ref={belt}>
        {waiting.map((i) => {
          const card = cards[i]!;
          return (
            <div
              key={i}
              className={`fc-card${i === front ? " fc-card--front" : ""}`}
              role="group"
              aria-label={i === front ? `${words.front}: ${spoken(i)}` : spoken(i)}
            >
              <span aria-hidden="true">{card.text}</span>
              {i === front ? picture(card.text, card.shells) : null}
            </div>
          );
        })}
        {waiting.length === 0 ? <span>{words.empty}</span> : null}
      </div>
      <div className="fc-crates">
        {crates.map((label, k) => (
          <div key={label} className="fc-crate">
            <button type="button" className="fc-put" aria-label={`${words.crate} ${label}`} disabled={locked || front === undefined} onClick={() => put(k)}>
              {label}
            </button>
            {cards.map((card, i) =>
              homes[i] === k ? (
                <button key={i} type="button" className="fc-in" aria-label={`${words.back} ${card.text}`} disabled={locked} onClick={() => takeBack(i)}>
                  {card.text}
                </button>
              ) : null,
            )}
          </div>
        ))}
      </div>
      <button type="button" className="fg-go fc-go" disabled={locked || front !== undefined} onClick={check}>
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
