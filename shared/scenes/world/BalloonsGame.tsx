import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { judgeBalloons } from "../../world-games/balloons.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { BalloonsGame as BalloonsData } from "./types.js";

const CSS = `
.fg--w-balloons .bl-board{position:relative;width:min(94vw,380px);aspect-ratio:1;margin:0 auto;border-radius:24px;background:linear-gradient(#cdeefa,#eaf8fd 70%,#f6dfa4);touch-action:manipulation;user-select:none}
.fg--w-balloons .bl-board svg{display:block;width:100%;height:100%}
.fg--w-balloons .bl-balloon{position:absolute;width:48px;height:48px;margin:-24px 0 0 -24px;padding:0;border:0;border-radius:50%;background:transparent;cursor:pointer;display:flex;align-items:center;justify-content:center;font-size:30px}
.fg--w-balloons .bl-balloon span{width:36px;height:42px;border-radius:50%;border:2px solid #17212b;box-shadow:inset 7px 8px 0 -3px rgba(255,255,255,.55)}
.fg--w-balloons .bl-balloon[aria-pressed="true"] span{width:auto;height:auto;border:0;box-shadow:none}
.fg--w-balloons .bl-balloon:focus-visible{outline:3px solid var(--ink)}
.fg--w-balloons .bl-say{margin:8px 0;min-height:1.4em;font-weight:800;color:var(--ink);text-align:center}
.fg--w-balloons .bl-row{display:flex;justify-content:center}
`;

const PAINT = ["#ef4444", "#f59e0b", "#22c55e", "#8b5cf6", "#ec4899"];

export function BalloonsGame({ scene, outcome, onAnswer }: SceneRendererProps<BalloonsData>) {
  useGameStyles("w-balloons", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { path, spots, words, skin, ui } = scene;
  const [popped, setPopped] = useState<string[]>([]);
  const [say, setSay] = useState("");

  const tap = (id: string): void => {
    if (locked) return;
    const back = popped.includes(id);
    const next = back ? popped.filter((p) => p !== id) : [...popped, id];
    setPopped(next);
    const text = `${back ? words.back : words.popped} ${words.count} ${next.length}`;
    setSay(text);
    announce(text);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-balloons">
      <div className="bl-board">
        <svg viewBox="0 0 100 100" role="img" aria-label={words.board}>
          <path d={path} fill="#ffd166" stroke="#5b3a12" strokeWidth={1.4} strokeLinejoin="miter" />
          {spots.map((s) => (
            <g key={s.id}>
              {!popped.includes(s.id) && <line x1={s.x} y1={s.y} x2={s.bx} y2={s.by} stroke="#17212b" strokeWidth={0.5} />}
              <circle cx={s.x} cy={s.y} r={1} fill="#17212b" />
            </g>
          ))}
        </svg>
        {spots.map((s, i) => {
          const gone = popped.includes(s.id);
          return (
            <button
              key={s.id}
              type="button"
              className="bl-balloon"
              style={{ left: `${s.bx}%`, top: `${s.by}%` }}
              aria-label={`${words.balloon} ${i + 1}`}
              aria-pressed={gone}
              disabled={locked}
              onClick={() => tap(s.id)}
            >
              {gone ? <span aria-hidden="true">💥</span> : <span style={{ background: PAINT[s.colour] }} />}
            </button>
          );
        })}
      </div>
      <p className="bl-say">{say}</p>
      <div className="bl-row">
        <button type="button" className="fg-go" disabled={locked} onClick={() => send(judgeBalloons(spots, popped))}>
          {words.done}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
