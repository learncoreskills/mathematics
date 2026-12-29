import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { ShutterGame as ShutterData } from "./types.js";

const CSS = `
.fg--w-shutter .sh-sign{padding:.3rem 1.2rem;border-radius:14px;background:#fff;border:4px solid var(--c1);color:var(--ink);font-weight:900;font-size:1.3rem}
.fg--w-shutter .sh-frame{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));width:min(92vw,360px);border:5px solid var(--ink);border-radius:10px;background:#fff;overflow:hidden}
.fg--w-shutter .sh-cell{aspect-ratio:1;display:grid;place-items:center;box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--ink) 35%,white)}
.fg--w-shutter .sh-cover{background:var(--c1);box-shadow:none}
.fg--w-shutter .sh-empty{color:var(--ink);opacity:.55;font-size:2rem;font-weight:900}
.fg--w-shutter .sh-open{animation:fg-pop .4s ease}
.fg--w-shutter .sh-block{width:72%;aspect-ratio:1;border-radius:8px;background:var(--c2);border:3px solid var(--ink);display:grid;place-items:center}
.fg--w-shutter .sh-block::after{content:"";width:45%;aspect-ratio:1;border-radius:50%;border:3px solid var(--ink);background:#fff}
.fg--w-shutter .sh-how{margin:0;max-width:360px;text-align:center;color:var(--ink);font-weight:700}
.fg--w-shutter .sh-pile{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:.3rem;width:min(92vw,360px);min-height:64px;padding:.4rem;border-radius:16px;border:3px dashed var(--c1);background:#fff}
.fg--w-shutter .sh-take{position:relative;width:56px;height:56px;display:grid;place-items:center;padding:0;border:0;background:none;cursor:pointer}
.fg--w-shutter .sh-take .sh-block{width:46px}
.fg--w-shutter .sh-minus{position:absolute;top:0;right:0;width:20px;height:20px;border-radius:50%;border:2px solid var(--ink);background:#fff;color:var(--ink);font-weight:900;line-height:16px;text-align:center}
.fg--w-shutter .sh-actions{display:flex;flex-wrap:wrap;justify-content:center;gap:.8rem}
.fg--w-shutter .sh-btn{min-height:52px;padding:.3rem 1.2rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;font-size:1.05rem;cursor:pointer}
.fg--w-shutter .sh-btn:disabled{opacity:.5}
`;

const MOST = 10;

/** Block shutter: build as many blocks as hide behind the shutter, then open it. */
export function ShutterGame({ scene, outcome, onAnswer }: SceneRendererProps<ShutterData>) {
  useGameStyles("w-shutter", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [built, setBuilt] = useState(0);
  const { whole, seen, mirrored, words, skin, ui } = scene;
  const open = outcome === "correct";

  const change = (n: number): void => {
    setBuilt(n);
    announce(`${words.pile} ${String(n)}`);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-shutter">
      <div className="sh-sign">
        {words.total} {whole}
      </div>
      <div className="sh-frame" role="img" aria-label={`${words.frame} ${String(seen)}${whole < MOST ? `. ${words.empty} ${String(MOST - whole)}` : ""}`}>
        {Array.from({ length: MOST }, (_, spot) => {
          // Blocks fill the top row first, from the left; a mirrored frame fills from the right.
          const column = spot % 5;
          const i = spot - column + (mirrored ? 4 - column : column);
          const empty = i >= whole;
          const covered = i >= seen && !empty && !open;
          return (
            <span key={spot} className={`sh-cell${covered ? " sh-cover" : ""}${open && i >= seen && !empty ? " sh-open" : ""}`} data-cover={covered}>
              {empty ? <span className="sh-empty">✕</span> : covered ? null : <span className="sh-block" />}
            </span>
          );
        })}
      </div>
      <p className="sh-how">{words.how}</p>
      <div className="sh-pile" role="group" aria-label={`${words.pile} ${String(built)}`}>
        {Array.from({ length: built }, (_, i) => (
          <button key={i} type="button" className="sh-take" aria-label={`${words.take} ${String(i + 1)}`} disabled={locked} onClick={() => change(built - 1)}>
            <span className="sh-block" aria-hidden="true" />
            <span className="sh-minus" aria-hidden="true">
              −
            </span>
          </button>
        ))}
      </div>
      <div className="sh-actions">
        <button type="button" className="sh-btn" disabled={locked || built >= MOST} onClick={() => change(built + 1)}>
          <span aria-hidden="true">➕ </span>
          {words.add}
        </button>
        <button type="button" className="sh-btn" disabled={locked || built === 0} onClick={() => change(built - 1)}>
          <span aria-hidden="true">➖ </span>
          {words.take}
        </button>
        <button type="button" className="fg-go" disabled={locked || built === 0} onClick={() => send(String(built))}>
          {words.open}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
