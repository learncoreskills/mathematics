import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { LeafDucksGame as LeafDucksData } from "./types.js";

const CSS = `
.fg--w-leafducks .ld-creek{display:flex;flex-direction:column;align-items:center;gap:.7rem;width:min(94vw,420px);padding:.9rem .5rem;border-radius:24px;background:#cfeaf7;border:4px solid #3d86a8}
.fg--w-leafducks .ld-leaf{display:flex;align-items:center;justify-content:center;width:170px;height:100px;border-radius:90% 10% 90% 10%;background:#5fae4a;border:4px solid #1f6b35}
.fg--w-leafducks .ld-tag{min-width:64px;padding:.1rem .6rem;border-radius:14px;background:#fff;color:#10331b;font-size:2.2rem;font-weight:800;text-align:center}
.fg--w-leafducks .ld-row{display:flex;flex-wrap:wrap;justify-content:center;gap:.5rem}
.fg--w-leafducks .ld-duck{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-width:60px;min-height:76px;padding:.2rem;font-size:2.3rem;line-height:1}
.fg--w-leafducks .ld-num{display:flex;align-items:center;justify-content:center;min-width:40px;height:34px;border-radius:10px;border:3px dashed #3d86a8;color:#10331b;font-size:1.4rem;font-weight:800}
.fg--w-leafducks .ld-full{border-style:solid;background:#fff6b8}
.fg--w-leafducks .ld-stone{min-width:56px;min-height:52px;border-radius:45%;border:4px solid #6b6256;background:#e6ddcd;color:#2b251d;font-size:1.5rem;font-weight:800;cursor:pointer}
.fg--w-leafducks .ld-stone:disabled{opacity:.35;cursor:default}
.fg--w-leafducks .ld-undo{min-width:66px;min-height:52px;border-radius:999px;border:4px solid var(--c1);background:#fff;color:var(--ink);font-size:1.1rem;font-weight:800;cursor:pointer}
.fg--w-leafducks .ld-undo:disabled{opacity:.45;cursor:default}
`;

/** The numbers up to and including the first one that is not "1 more": what the answer is judged on. */
function judged(hidden: number, said: number[]): number[] {
  const bad = said.findIndex((n, i) => n !== hidden + i + 1);
  return bad < 0 ? said : said.slice(0, bad + 1);
}

/** Ducks Under the Leaf: count on from the number on the leaf by numbering the ducks on the creek. */
export function LeafDucksGame({ scene, outcome, onAnswer }: SceneRendererProps<LeafDucksData>) {
  useGameStyles("w-leafducks", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { hidden, loose, stones, words, skin, ui } = scene;
  const [said, setSaid] = useState<number[]>([]);

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-leafducks">
      <div className="ld-creek">
        <div className="ld-leaf" role="img" aria-label={`${words.leaf} ${String(hidden)}`}>
          <span className="ld-tag" aria-hidden="true">
            {hidden}
          </span>
        </div>
        <div className="ld-row" role="group" aria-label={words.creek}>
          {Array.from({ length: loose }, (_, i) => (
            <span key={i} className="ld-duck" role="img" aria-label={`${words.duck} ${String(i + 1)}: ${String(said[i] ?? "?")}`}>
              <span aria-hidden="true">🦆</span>
              <span className={`ld-num${said[i] === undefined ? "" : " ld-full"}`} aria-hidden="true">
                {said[i] ?? ""}
              </span>
            </span>
          ))}
        </div>
      </div>
      <div className="ld-row" role="group" aria-label={words.stones}>
        {stones.map((n) => (
          <button
            key={n}
            type="button"
            className="ld-stone"
            aria-label={`${words.stone} ${String(n)}`}
            disabled={locked || said.length === loose || said.includes(n)}
            onClick={() => {
              setSaid([...said, n]);
              announce(String(n));
            }}
          >
            {n}
          </button>
        ))}
      </div>
      <div className="ld-row">
        <button type="button" className="ld-undo" disabled={locked || said.length === 0} onClick={() => setSaid(said.slice(0, -1))}>
          ↩️ {ui["undo"]}
        </button>
        <button type="button" className="fg-go" disabled={locked || said.length < loose} onClick={() => send(judged(hidden, said).join(">"))}>
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
