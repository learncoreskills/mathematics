import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { SketchGame as SketchData } from "./types.js";

const CSS = `
.fg--w-sketch .sk-how{margin:0;max-width:30rem;font-weight:700;color:var(--ink);text-align:center}
.fg--w-sketch .sk-slate{display:grid;grid-template-columns:repeat(4,minmax(56px,70px));grid-auto-rows:64px;justify-content:center;gap:6px;width:min(94vw,360px);box-sizing:border-box;padding:.8rem .5rem;border:6px solid var(--c1);border-radius:36px 24px 40px 28px;background:#f1d9a3}
.fg--w-sketch .sk-spot{position:relative;display:flex;align-items:center;justify-content:center;width:100%;height:100%;padding:0;border:2px dotted rgba(107,68,35,.35);border-radius:50%;background:none;cursor:pointer}
.fg--w-sketch .sk-spot:nth-child(odd){transform:translateY(4px)}
.fg--w-sketch .sk-dot{width:34px;height:34px;border-radius:50%;background:#4a2c12}
.fg--w-sketch .sk-cross{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#b3121b;font-size:3.2rem;font-weight:900;line-height:1}
.fg--w-sketch .sk-ask{display:flex;align-items:center;gap:.4rem;margin:0;font-size:1.3rem;font-weight:800;color:var(--ink)}
.fg--w-sketch .sk-numbers{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;max-width:360px}
.fg--w-sketch .sk-num{width:52px;height:52px;border:3px solid var(--c1);border-radius:14px;background:#fff;color:#1d1208;font-size:1.6rem;font-weight:800;cursor:pointer}
.fg--w-sketch button:disabled{cursor:default}
.fg--w-sketch .sk-say{margin:0;font-weight:800;font-size:1.4rem;color:var(--ink)}
`;

type Mark = "empty" | "dot" | "out";

/** Sketch in the Sand: draw a dot for each one, cross out the ones that leave, then tap how many there are now. */
export function SketchGame({ scene, outcome, onAnswer }: SceneRendererProps<SketchData>) {
  useGameStyles("w-sketch", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { prefilled, spots, icon, words, skin, ui } = scene;
  const [marks, setMarks] = useState<Mark[]>(() => Array.from({ length: spots }, (_, i) => (i < prefilled ? "dot" : "empty")));
  const [history, setHistory] = useState<Mark[][]>([]);
  const dots = marks.filter((m) => m !== "empty").length;
  const crossed = marks.filter((m) => m === "out").length;

  const tap = (i: number): void => {
    // Sand -> dot -> crossed out -> dot again. Only "undo" takes a dot away.
    const next: Mark = marks[i] === "dot" ? "out" : "dot";
    setHistory([...history, marks]);
    setMarks(marks.map((m, j) => (j === i ? next : m)));
    announce(`${words.spot} ${String(i + 1)}: ${words[next]}`);
  };
  const undo = (): void => {
    const last = history[history.length - 1];
    if (last === undefined) return;
    setMarks(last);
    setHistory(history.slice(0, -1));
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-sketch">
      {prefilled > 0 ? <p className="sk-how">{words.first}</p> : null}
      <p className="sk-how">{words.how}</p>
      <div className="sk-slate" role="group" aria-label={words.slate}>
        {marks.map((m, i) => (
          <button key={i} type="button" className="sk-spot" aria-label={`${words.spot} ${String(i + 1)}: ${words[m]}`} disabled={locked} onClick={() => tap(i)}>
            {m === "empty" ? null : <span className="sk-dot" aria-hidden="true" />}
            {m === "out" ? (
              <span className="sk-cross" aria-hidden="true">
                ✕
              </span>
            ) : null}
          </button>
        ))}
      </div>
      <button type="button" className="fg-go" disabled={locked || history.length === 0} onClick={undo}>
        {ui["undo"]}
      </button>
      <p className="sk-ask">
        <span aria-hidden="true">{icon}</span>
        {words.ask}
      </p>
      <div className="sk-numbers" role="group" aria-label={words.ask}>
        {Array.from({ length: 11 }, (_, n) => (
          <button
            key={n}
            type="button"
            className="sk-num"
            aria-label={`${words.answer} ${String(n)}`}
            disabled={locked}
            onClick={() => send(`${String(dots)}x${String(crossed)}n${String(n)}`)}
          >
            {n}
          </button>
        ))}
      </div>
      {outcome === "correct" ? <p className="sk-say">{`${scene.sum} = ${String(dots - crossed)}`}</p> : null}
      {region}
    </GameShell>
  );
}
