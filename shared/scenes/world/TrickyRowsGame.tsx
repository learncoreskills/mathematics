import { useState } from "react";

import type { SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { TrickyRowsGame as TrickyRowsData } from "./types.js";

const CSS = `
.fg--w-trickyrows .tr-creek{display:flex;flex-direction:column;gap:.6rem;width:min(94vw,600px)}
.fg--w-trickyrows .tr-bank{border:4px solid var(--c1);border-radius:20px;background:#bfe6f5;padding:.4rem}
.fg--w-trickyrows button{align-self:flex-start;min-width:56px;min-height:52px;border:3px solid var(--c1);border-radius:16px;background:var(--c2);color:var(--ink);font-weight:800;font-size:1.1rem;cursor:pointer;box-shadow:0 4px 0 rgba(0,0,0,.2);padding:.2rem .8rem}
.fg--w-trickyrows button:disabled{opacity:.5;cursor:default}
.fg--w-trickyrows button.tr-chosen{background:#ffe27a;opacity:1}
.fg--w-trickyrows .tr-track{position:relative;container-type:inline-size;height:52px;margin-top:.4rem;border-radius:14px;background:#f3e2bd}
.fg--w-trickyrows .tr-two{height:104px}
.fg--w-trickyrows .tr-thing{position:absolute;transform:translate(-50%,-50%);display:flex;align-items:center;justify-content:center;line-height:1;transition:left .9s ease,top .9s ease}
.fg--w-trickyrows button.tr-same{align-self:center;min-width:160px}
.fg--w-trickyrows .tr-why{margin:0;text-align:center;font-weight:800}
@media (prefers-reduced-motion:reduce){.fg--w-trickyrows .tr-thing{transition:none}}
`;

const ROWS = [
  { id: "top", face: "🦦", name: "otter", row: "otterRow" },
  { id: "bottom", face: "🦫", name: "beaver", row: "beaverRow" },
] as const;

/** Tricky Rows: one row stretched, one squeezed. Count them, then say who has more. */
export function TrickyRowsGame({ scene, outcome, onAnswer }: SceneRendererProps<TrickyRowsData>) {
  useGameStyles("w-trickyrows", CSS);
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [chosen, setChosen] = useState<string | null>(null);
  const { words, skin, ui, emoji, size } = scene;
  // Feedback only: after a right answer, both rows line up one behind the other, so the leftovers can be seen.
  const matched = outcome === "correct";
  const twoLines = scene.top.some(([, line]) => line === 1);
  const perLine = twoLines ? 10 : Math.max(scene.top.length, scene.bottom.length);
  const step = 92 / (perLine - 1);
  const height = (line: number) => (twoLines ? 27 + 46 * line : 50);

  const choose = (id: string) => {
    setChosen(id);
    send(id);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-trickyrows">
      <div className="tr-creek">
        {ROWS.map((r) => (
          <div key={r.id} className="tr-bank">
            <button type="button" className={chosen === r.id ? "tr-chosen" : undefined} aria-label={words[r.name]} disabled={locked} onClick={() => { choose(r.id); }}>
              <span aria-hidden="true">{r.face} </span>
              {words[r.name]}
            </button>
            <div className={twoLines ? "tr-track tr-two" : "tr-track"} role="group" aria-label={words[r.row]}>
              {scene[r.id].map(([x, line], i) => (
                <span
                  key={i}
                  className="tr-thing"
                  role="img"
                  aria-label={words.thing}
                  style={{
                    left: `${String(matched ? 4 + step * (i % perLine) : x)}%`,
                    top: `${String(height(matched ? Math.floor(i / perLine) : line))}%`,
                    width: `${String(size)}cqw`,
                    height: `${String(size)}cqw`,
                    fontSize: `${String(size * 0.85)}cqw`,
                  }}
                >
                  {emoji}
                </span>
              ))}
            </div>
          </div>
        ))}
        <button type="button" className={chosen === "same" ? "tr-same tr-chosen" : "tr-same"} aria-label={words.same} disabled={locked} onClick={() => { choose("same"); }}>
          <span aria-hidden="true">🤝 </span>
          {words.same}
        </button>
        {matched ? <p className="tr-why">{words.matched}</p> : null}
      </div>
    </GameShell>
  );
}
