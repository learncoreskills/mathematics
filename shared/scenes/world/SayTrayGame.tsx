import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { SAY_MAX } from "../../world-games/saytray.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { SayTrayGame as SayTrayData } from "./types.js";

const CSS = `
.fg--w-saytray .st-talk{display:flex;flex-wrap:wrap;justify-content:center;gap:.6rem}
.fg--w-saytray .st-bubble{min-height:56px;max-width:min(96vw,420px);padding:.4rem 1rem;border:4px solid var(--c1);border-radius:18px 18px 18px 4px;background:#fff;color:var(--ink);font-size:1.2rem;font-weight:800;cursor:pointer}
.fg--w-saytray .st-box{width:min(96vw,340px);align-self:center;box-sizing:border-box;padding:.4rem;background:#fff;border:4px solid var(--c1);border-radius:16px}
.fg--w-saytray .st-bag{border-style:dashed;background:var(--c2)}
.fg--w-saytray .st-owner{margin:0 0 .2rem;font-weight:800;color:var(--ink);font-size:1.1rem}
.fg--w-saytray .st-grid{display:grid;grid-template-columns:repeat(5,1fr);grid-auto-rows:50px;min-height:50px;place-items:center}
.fg--w-saytray .st-bag .st-grid{min-height:100px}
.fg--w-saytray .st-spread{grid-template-columns:repeat(4,1fr);grid-template-rows:repeat(3,50px)}
.fg--w-saytray .st-key{width:48px;height:48px;padding:0;border:0;background:none;display:grid;place-items:center;line-height:1;font-size:1.9rem}
.fg--w-saytray button.st-key:not(:disabled){cursor:pointer}
.fg--w-saytray .st-big{font-size:2.5rem}
.fg--w-saytray .st-small{font-size:1.2rem}
.fg--w-saytray .st-add{align-self:center;min-height:56px;padding:.3rem 1.2rem;border:4px solid var(--c1);border-radius:14px;background:#fff;color:var(--ink);font-size:1.2rem;font-weight:800;cursor:pointer}
.fg--w-saytray .st-add:disabled{cursor:default;opacity:.6}
`;

/** Says a sentence aloud for early readers, where the browser can. */
function speak(text: string, lang: string): void {
  if (typeof window.speechSynthesis === "undefined" || typeof SpeechSynthesisUtterance === "undefined") return;
  const line = new SpeechSynthesisUtterance(text);
  line.lang = lang;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(line);
}

/** Say It with Words: put keys in your bag until the words in the speech bubbles are true. */
export function SayTrayGame({ scene, outcome, onAnswer }: SceneRendererProps<SayTrayData>) {
  useGameStyles("w-saytray", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { friends, bubbles, spread, words, skin, ui } = scene;
  const [count, setCount] = useState(0);

  const change = (by: number): void => {
    setCount(count + by);
    announce(`${words.bag}: ${String(count + by)}`);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-saytray">
      <div className="st-talk" role="group" aria-label={words.talk}>
        {bubbles.map((b) => (
          <button
            key={b.who}
            type="button"
            className="st-bubble"
            onClick={() => {
              speak(b.text, words.lang);
              announce(`${b.name}: ${b.text}`);
            }}
          >
            <span aria-hidden="true">{b.face} </span>
            {b.name}: “{b.text}” <span aria-hidden="true">🔊</span>
          </button>
        ))}
      </div>
      {friends.map((friend) => (
        <div key={friend.id} className="st-box" role="group" aria-label={friend.name}>
          <p className="st-owner">
            <span aria-hidden="true">{friend.face} </span>
            {friend.name}
          </p>
          <div className={`st-grid${spread ? " st-spread" : ""}`}>
            {friend.cells.map((cell, i) => (
              <span
                key={cell}
                className={`st-key st-${friend.size}`}
                style={spread ? { gridColumn: (cell % 4) + 1, gridRow: Math.floor(cell / 4) + 1 } : undefined}
                role="img"
                aria-label={`${friend.name}: ${words.key} ${String(i + 1)}`}
              >
                🔑
              </span>
            ))}
          </div>
        </div>
      ))}
      <div className="st-box st-bag" role="group" aria-label={words.bag}>
        <p className="st-owner">
          <span aria-hidden="true">🎒 </span>
          {words.bag} <small>({words.out})</small>
        </p>
        <div className="st-grid">
          {Array.from({ length: count }, (_, i) => (
            <button key={i} type="button" className="st-key" disabled={locked} aria-label={`${words.bag}: ${words.key} ${String(i + 1)}`} onClick={() => change(-1)}>
              🔑
            </button>
          ))}
        </div>
      </div>
      <button type="button" className="st-add" disabled={locked || count >= SAY_MAX} aria-label={words.add} onClick={() => change(1)}>
        🔑 {words.add}
      </button>
      <button type="button" className="fg-go" disabled={locked || count === 0} onClick={() => send(String(count))}>
        {words.done}
      </button>
      {region}
    </GameShell>
  );
}
