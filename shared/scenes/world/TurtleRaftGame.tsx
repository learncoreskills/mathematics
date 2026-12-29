import { useState } from "react";
import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { judgeRafts, type Raft } from "../../world-games/turtleraft.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { TurtleRaftGame as TurtleRaftData } from "./types.js";

const CSS = `
.fg--w-turtleraft .tr-raft{display:grid;justify-items:center;gap:6px;width:min(94vw,440px);padding:10px;border-radius:18px;background:repeating-linear-gradient(90deg,#c9945a 0 34px,#b07c45 34px 38px);border:4px solid #7a4f24}
.fg--w-turtleraft .tr-sum{padding:2px 16px;border-radius:14px;background:#fff;color:var(--ink);font-size:2rem;font-weight:900}
.fg--w-turtleraft .tr-seats{display:grid;grid-template-columns:repeat(5,30px);gap:6px;justify-content:center}
.fg--w-turtleraft .tr-seat{width:30px;height:30px;border-radius:50%;border:3px dashed #fff;background:#ffffff55}
.fg--w-turtleraft .tr-pads{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;width:min(94vw,440px);padding:10px;border-radius:22px;background:#cfeefc;border:4px solid var(--c1)}
.fg--w-turtleraft .tr-pad{display:grid;justify-items:center;align-content:center;gap:2px;min-height:76px;padding:4px;border-radius:46% 46% 46% 46%/40% 40% 40% 40%;border:4px solid #3f8f4a;background:#bfe6a3;color:var(--ink);font-size:1.6rem;font-weight:900;cursor:pointer}
.fg--w-turtleraft .tr-pad[aria-pressed="true"]{background:#fff7c2;border-color:#c99a00;box-shadow:0 0 0 4px #c99a00}
.fg--w-turtleraft .tr-pad:disabled{cursor:default;opacity:.45}
.fg--w-turtleraft .tr-group{display:grid;grid-template-columns:repeat(5,18px);justify-content:center;font-size:15px;line-height:19px}
.fg--w-turtleraft .tr-group[data-n="1"]{grid-template-columns:18px}
.fg--w-turtleraft .tr-group[data-n="2"]{grid-template-columns:repeat(2,18px)}
.fg--w-turtleraft .tr-group[data-n="3"]{grid-template-columns:repeat(3,18px)}
.fg--w-turtleraft .tr-group[data-n="4"]{grid-template-columns:repeat(4,18px)}
.fg--w-turtleraft .tr-dot{width:12px;height:12px;margin:3px;border-radius:50%;background:#2f5d3a}
.fg--w-turtleraft .tr-btn{min-height:50px;min-width:50px;padding:0 1.2rem;border-radius:999px;border:4px solid var(--c1);background:#fff;color:var(--ink);font-size:1.15rem;font-weight:800;cursor:pointer}
.fg--w-turtleraft .tr-btn:disabled{opacity:.45;cursor:default}
.fg--w-turtleraft .tr-list{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;margin:0;padding:0;list-style:none}
.fg--w-turtleraft .tr-list li{min-width:6rem;padding:2px 10px;border-radius:12px;border:3px solid #7a4f24;background:#f6dfb3;color:var(--ink);font-size:1.3rem;font-weight:900;text-align:center}
.fg--w-turtleraft .tr-how{margin:0;color:var(--ink);font-weight:800;text-align:center}
.fg--w-turtleraft .tr-row{display:flex;flex-wrap:wrap;justify-content:center;gap:8px}
`;

/** Turtle Rafts: load two lily pads that make the raft's number, then find another way. */
export function TurtleRaftGame({ scene, outcome, onAnswer }: SceneRendererProps<TurtleRaftData>) {
  useGameStyles("w-turtleraft", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { whole, want, every, look, cards, words, skin, ui } = scene;
  const [picked, setPicked] = useState<number[]>([]);
  /** Loaded rafts, each as the two pad positions it took. */
  const [rafts, setRafts] = useState<[number, number][]>([]);

  const taken = new Set(rafts.flat());
  const full = !every && rafts.length >= want;
  const numbers: Raft[] = rafts.map(([i, j]) => [cards[i]!, cards[j]!]);
  const turtles = (n: number) => `${String(n)} ${n === 1 ? words.turtle : words.turtles}`;

  const tap = (i: number) => {
    if (picked.includes(i)) setPicked(picked.filter((p) => p !== i));
    else if (picked.length < 2) setPicked([...picked, i]);
  };
  const climb = () => {
    const [i, j] = picked;
    if (i === undefined || j === undefined || full) return;
    setRafts([...rafts, [i, j]]);
    setPicked([]);
    announce(`${words.raft} ${String(rafts.length + 1)}: ${String(cards[i])} ${words.and} ${String(cards[j])}`);
  };

  const first = picked[0] === undefined ? "…" : String(cards[picked[0]]);
  const second = picked[1] === undefined ? "…" : String(cards[picked[1]]);

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-turtleraft">
      <div className="tr-raft">
        <span className="tr-sum">{whole}</span>
        {look === "turtles" && (
          <span className="tr-seats" aria-hidden="true">
            {Array.from({ length: whole }, (_, i) => (
              <span key={i} className="tr-seat" />
            ))}
          </span>
        )}
        <span className="tr-sum">
          {first} + {second}
        </span>
      </div>
      <div className="tr-pads">
        {cards.map((n, i) => (
          <button
            key={i}
            type="button"
            className="tr-pad"
            aria-label={`${words.pad} ${String(i + 1)}: ${taken.has(i) ? words.gone : turtles(n)}`}
            aria-pressed={picked.includes(i)}
            disabled={locked || full || taken.has(i)}
            onClick={() => tap(i)}
          >
            {!taken.has(i) && (
              <>
                <span aria-hidden="true">{n}</span>
                {look !== "numbers" && (
                  <span className="tr-group" data-n={Math.min(n, 5)} aria-hidden="true">
                    {Array.from({ length: n }, (_, k) => (look === "turtles" ? <span key={k}>🐢</span> : <span key={k} className="tr-dot" />))}
                  </span>
                )}
              </>
            )}
          </button>
        ))}
      </div>
      <button type="button" className="tr-btn" disabled={locked || full || picked.length < 2} onClick={climb}>
        {words.climb}
      </button>
      <ul className="tr-list" aria-label={words.kept}>
        {Array.from({ length: every ? rafts.length : want }, (_, i) => {
          const raft = numbers[i];
          return <li key={i}>{raft ? `${String(raft[0])} + ${String(raft[1])}` : "…"}</li>;
        })}
      </ul>
      <p className="tr-how">{words.how}</p>
      <div className="tr-row">
        <button
          type="button"
          className="tr-btn"
          disabled={locked || rafts.length === 0}
          onClick={() => {
            setRafts(rafts.slice(0, -1));
            setPicked([]);
          }}
        >
          {ui["undo"]}
        </button>
        <button type="button" className="fg-go" disabled={locked} onClick={() => send(judgeRafts(whole, want, every, numbers))}>
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
