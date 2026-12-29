import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { judgeLift } from "../../world-games/liftmove.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { LiftMoveGame as LiftMoveData } from "./types.js";

const CSS = `
.fg--w-liftmove .lm-towers{display:flex;flex-wrap:wrap;gap:.6rem;justify-content:center}
.fg--w-liftmove .lm-tower{display:flex;gap:.4rem;padding:.4rem;border:4px solid #c62828;border-radius:14px;background:#fff}
.fg--w-liftmove .lm-blue{border-color:#1565c0}
.fg--w-liftmove .lm-car{display:flex;flex-direction:column;align-items:center;gap:.2rem;min-width:76px;color:var(--ink);font-weight:800}
.fg--w-liftmove .lm-num{font-size:1.9rem;font-weight:900}
.fg--w-liftmove .lm-blocks{display:flex;flex-wrap:wrap;align-items:flex-end;gap:2px;max-width:92px;min-height:44px}
.fg--w-liftmove .lm-rod{width:7px;height:42px;border:1px solid var(--ink);background:repeating-linear-gradient(var(--c2) 0 3px,var(--c1) 3px 4px)}
.fg--w-liftmove .lm-cube{width:8px;height:8px;border:1px solid var(--ink);background:var(--c2)}
.fg--w-liftmove .lm-row{display:flex;flex-wrap:wrap;gap:.4rem;justify-content:center;max-width:340px;margin:0 auto}
.fg--w-liftmove button.lm-btn{min-width:52px;min-height:48px;border:3px solid var(--c1);border-radius:14px;background:#fff;color:var(--ink);font-size:1.3rem;font-weight:900;cursor:pointer}
.fg--w-liftmove button.lm-btn[aria-pressed="true"]{background:var(--c2);outline:3px solid var(--ink)}
.fg--w-liftmove button.lm-btn:disabled{opacity:.5;cursor:default}
`;

interface State {
  card: number | null;
  written: string;
}

function Blocks({ n }: { n: number }) {
  return (
    <span className="lm-blocks" aria-hidden="true">
      {Array.from({ length: Math.floor(n / 10) }, (_, i) => (
        <span key={`t${i}`} className="lm-rod" />
      ))}
      {Array.from({ length: n % 10 }, (_, i) => (
        <span key={`o${i}`} className="lm-cube" />
      ))}
    </span>
  );
}

/** Which Lift Moved?: tap the card for the red lift's move, then write the blue lift's floor. */
export function LiftMoveGame({ scene, outcome, onAnswer }: SceneRendererProps<LiftMoveData>) {
  useGameStyles("w-liftmove", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { before, after, shown, back, cards, blocks, words, skin, ui } = scene;
  const [history, setHistory] = useState<State[]>([{ card: null, written: "" }]);
  const now = history[history.length - 1]!;

  const push = (next: State, spoken: string): void => {
    setHistory([...history, next]);
    announce(spoken);
  };
  const cardName = (move: number): string => (move > 0 ? words.up : words.down).replace("#", String(Math.abs(move)));

  const car = (title: string, value: number | null) => (
    <span className="lm-car">
      <span>{title}</span>
      <span className="lm-num">{value ?? (now.written === "" ? "?" : now.written)}</span>
      {blocks && value !== null && <Blocks n={value} />}
    </span>
  );

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-liftmove">
      <div className="lm-towers">
        <div className="lm-tower" role="group" aria-label={`${words.red}: ${words.before} ${before}, ${words.after} ${after}`}>
          {car(`🏎️ ${words.before}`, before)}
          {car(`🏁 ${words.after}`, after)}
        </div>
        <div className="lm-tower lm-blue" role="group" aria-label={`${words.blue}: ${back ? words.end : words.start} ${shown}`}>
          {car(`🚙 ${words.start}`, back ? null : shown)}
          {car(`🏁 ${words.end}`, back ? shown : null)}
        </div>
      </div>
      <div className="lm-row" role="group" aria-label={words.cards}>
        {cards.map((move) => (
          <button key={move} type="button" className="lm-btn" aria-pressed={now.card === move} disabled={locked} onClick={() => push({ ...now, card: move }, cardName(move))}>
            {move > 0 ? "⬆️ " : "⬇️ "}
            {cardName(move)}
          </button>
        ))}
      </div>
      <div className="lm-row" role="group" aria-label={words.mine}>
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((d) => (
          <button
            key={d}
            type="button"
            className="lm-btn"
            aria-label={`${words.floor} ${d}`}
            disabled={locked || now.written.length >= 3}
            onClick={() => push({ ...now, written: `${now.written}${d}` }, `${words.floor} ${now.written}${d}`)}
          >
            {d}
          </button>
        ))}
        <button type="button" className="lm-btn" aria-label={words.erase} disabled={locked || now.written === ""} onClick={() => push({ ...now, written: now.written.slice(0, -1) }, words.erase)}>
          ⌫
        </button>
      </div>
      <div className="lm-row">
        <button type="button" className="lm-btn" disabled={locked || history.length === 1} onClick={() => setHistory(history.slice(0, -1))}>
          {ui["undo"]}
        </button>
        <button
          type="button"
          className="fg-go"
          disabled={locked || now.card === null || now.written === ""}
          onClick={() => send(judgeLift({ move: after - before, shown, back }, now.card!, Number(now.written)))}
        >
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
