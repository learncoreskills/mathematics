import { useRef, useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { MakeFairGame as MakeFairData } from "./types.js";

const CSS = `
.fg--w-makefair .mf-say{margin:0;max-width:360px;font-size:1.1rem;font-weight:800;text-align:center}
.fg--w-makefair .mf-plate{width:min(94vw,360px);box-sizing:border-box;padding:.3rem;border:3px solid var(--ink);border-radius:22px;background:#e4f1f8}
.fg--w-makefair .mf-plate[data-mine="true"]{border:4px dashed var(--c1);background:#fff6cf}
.fg--w-makefair .mf-who{display:flex;justify-content:center;align-items:center;gap:.5rem;font-weight:800}
.fg--w-makefair .mf-face{font-size:2.2rem;line-height:1.1}
.fg--w-makefair .mf-grid{position:relative;height:156px;margin:0 auto;width:100%}
.fg--w-makefair .mf-grid[data-tight="true"]{width:80%}
.fg--w-makefair button.mf-item{position:absolute;width:48px;height:48px;margin:-24px 0 0 -24px;padding:0;border:3px solid transparent;border-radius:50%;background:transparent;font-size:2rem;line-height:1;cursor:pointer}
.fg--w-makefair button.mf-item[aria-pressed="true"]{background:#fff;border-color:var(--ink)}
.fg--w-makefair button.mf-item:disabled{cursor:default}
.fg--w-makefair button.mf-add{display:block;margin:0 auto;min-width:120px;min-height:56px;border:3px solid var(--c1);border-radius:14px;background:#fff;color:var(--ink);font-size:1.7rem;font-weight:800;cursor:pointer;box-shadow:0 4px 0 rgba(0,0,0,.2)}
.fg--w-makefair button.mf-add:disabled{cursor:default;opacity:.45;box-shadow:none}
`;

/** Make It Fair: change the one plate you may change until it holds as many treats as the other. */
export function MakeFairGame({ scene, outcome, onAnswer }: SceneRendererProps<MakeFairData>) {
  useGameStyles("w-makefair", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { mine, theirs, treat, top, words, skin, ui } = scene;
  const [cells, setCells] = useState<number[]>(() => mine.order.slice(0, mine.start));
  const [marked, setMarked] = useState<number[]>([]);
  const addRef = useRef<HTMLButtonElement>(null);
  const next = mine.order.find((cell) => !cells.includes(cell));

  const place = (cell: number) => ({ left: `${String((cell % 5) * 20 + 10)}%`, top: 26 + Math.floor(cell / 5) * 52 });

  const add = () => {
    if (next === undefined) return;
    setCells([...cells, next]);
    announce(words.added);
  };
  const take = (cell: number) => {
    setCells(cells.filter((c) => c !== cell));
    announce(words.taken);
    // The tapped treat is gone, so keyboard focus moves to the add button.
    addRef.current?.focus();
  };

  const plate = (side: "mine" | "theirs") => {
    const own = side === "mine";
    const data = own ? mine : theirs;
    return (
      <div key={side} className="mf-plate" data-mine={own} role="group" aria-label={own ? words.plateMine : words.plateTheirs}>
        <div className="mf-who">
          <span className="mf-face" aria-hidden="true">
            {data.face}
          </span>
          <span>
            <span aria-hidden="true">{own ? "✋ " : "🔒 "}</span>
            {own ? words.yours : words.keeps}
          </span>
        </div>
        <div className="mf-grid" data-tight={data.tight}>
          {(own ? cells : theirs.cells).map((cell, i) => (
            <button
              key={cell}
              type="button"
              className="mf-item"
              style={place(cell)}
              aria-label={`${own ? words.take : words.count} ${String(i + 1)}`}
              aria-pressed={own ? undefined : marked.includes(cell)}
              disabled={locked}
              onClick={() => (own ? take(cell) : setMarked(marked.includes(cell) ? marked.filter((c) => c !== cell) : [...marked, cell]))}
            >
              <span aria-hidden="true">{treat}</span>
            </button>
          ))}
        </div>
        {own && (
          <button ref={addRef} type="button" className="mf-add" aria-label={words.add} disabled={locked || next === undefined} onClick={add}>
            <span aria-hidden="true">➕ {treat}</span>
          </button>
        )}
      </div>
    );
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-makefair">
      <p className="mf-say">{words.say}</p>
      {(top === "mine" ? (["mine", "theirs"] as const) : (["theirs", "mine"] as const)).map(plate)}
      <button type="button" className="fg-go" aria-label={words.check} disabled={locked} onClick={() => send(String(cells.length))}>
        <span aria-hidden="true">✅ </span>
        {words.check}
      </button>
      {region}
    </GameShell>
  );
}
