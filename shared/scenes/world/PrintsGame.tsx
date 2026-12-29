import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { PrintsGame as PrintsData } from "./types.js";

const CSS = `
.fg--w-prints .pt-trail{display:flex;flex-wrap:wrap;justify-content:center;gap:.35rem;width:min(96vw,560px);margin:0;padding:.8rem .5rem;list-style:none;border-radius:24px;background:#f6e3b4;border:4px solid var(--c1)}
.fg--w-prints .pt-step:nth-child(even){transform:translateY(12px)}
.fg--w-prints .pt-print{position:relative;width:68px;height:78px;margin-top:14px;display:grid;place-items:center;border-radius:48% 48% 44% 44%;border:3px solid #7a5a22;background:#fff8e6;color:#3f2d12;font-size:1.6rem;font-weight:800;padding:0}
.fg--w-prints .pt-print::before{content:"";position:absolute;top:-13px;left:11px;width:10px;height:12px;border-radius:50%;background:#7a5a22;box-shadow:18px -3px 0 #7a5a22,36px 0 0 #7a5a22}
.fg--w-prints button.pt-print{border-style:dashed;cursor:pointer}
.fg--w-prints button.pt-print[aria-pressed="true"]{background:var(--c2);border-style:solid;box-shadow:0 0 0 4px var(--ink)}
.fg--w-prints .pt-row{display:flex;flex-wrap:wrap;justify-content:center;gap:.6rem;max-width:560px}
.fg--w-prints .pt-badge{min-height:52px;min-width:110px;padding:.3rem 1rem;border-radius:16px;border:4px solid var(--c1);background:#fff;color:var(--ink);font-size:1.1rem;font-weight:800;cursor:pointer}
.fg--w-prints .pt-badge[aria-pressed="true"]{background:var(--c2);box-shadow:0 0 0 4px var(--ink)}
.fg--w-prints .pt-key{width:52px;height:52px;border-radius:50%;border:3px solid var(--c1);background:#fff;color:var(--ink);font-size:1.3rem;font-weight:800;cursor:pointer;box-shadow:0 4px 0 rgba(0,0,0,.2)}
.fg--w-prints .pt-undo{min-height:52px;padding:.3rem 1.2rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
.fg--w-prints button:disabled{opacity:.5;cursor:default}
`;

/** Footprint trail: pick the rule badge of a number trail, then write the numbers that were washed away. */
export function PrintsGame({ scene, outcome, onAnswer }: SceneRendererProps<PrintsData>) {
  useGameStyles("w-prints", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { trail, badges, words, skin, ui } = scene;
  const holes = trail.flatMap((n, i) => (n === "" ? [i] : []));
  const [badge, setBadge] = useState("");
  const [typed, setTyped] = useState<Record<number, string>>({});
  const [at, setAt] = useState(holes[0]!);
  const value = typed[at] ?? "";
  const ready = badge !== "" && holes.every((i) => (typed[i] ?? "") !== "");

  const write = (text: string): void => {
    setTyped({ ...typed, [at]: text });
    announce(`${words.print} ${at + 1}: ${text === "" ? words.empty : text}`);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-prints">
      <ol className="pt-trail" aria-label={words.trail}>
        {trail.map((n, i) => (
          <li key={i} className="pt-step">
            {n === "" ? (
              <button type="button" className="pt-print" disabled={locked} aria-pressed={at === i} aria-label={`${words.print} ${i + 1}: ${typed[i] || words.empty}`} onClick={() => setAt(i)}>
                {typed[i] || "?"}
              </button>
            ) : (
              <span className="pt-print" role="img" aria-label={`${words.print} ${i + 1}: ${n}`}>
                <span aria-hidden="true">{n}</span>
              </span>
            )}
          </li>
        ))}
      </ol>
      <div className="pt-row" role="group" aria-label={words.badges}>
        {badges.map((b) => (
          <button
            key={b.id}
            type="button"
            className="pt-badge"
            disabled={locked}
            aria-pressed={badge === b.id}
            onClick={() => {
              setBadge(b.id);
              announce(b.name);
            }}
          >
            {b.name}
          </button>
        ))}
      </div>
      <div className="pt-row" role="group" aria-label={words.pad}>
        {["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"].map((d) => (
          <button key={d} type="button" className="pt-key" disabled={locked || value.length >= 3} onClick={() => write(value + d)}>
            {d}
          </button>
        ))}
      </div>
      <div className="pt-row">
        <button type="button" className="pt-undo" disabled={locked || value === ""} onClick={() => write(value.slice(0, -1))}>
          {ui["undo"]}
        </button>
        <button type="button" className="fg-go" disabled={locked || !ready} onClick={() => send(`${badge}:${holes.map((i) => Number(typed[i])).join(",")}`)}>
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
