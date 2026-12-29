import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { FISH_MAX, judgeFish } from "../../world-games/beatfish.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { BeatFishGame as BeatFishData } from "./types.js";

const CSS = `
.fg--w-beatfish .bf-rule{margin:0;padding:.3rem .9rem;border-radius:999px;background:#fff7c2;border:3px solid #c99a00;color:var(--ink);font-weight:900;text-align:center}
.fg--w-beatfish .bf-bank{display:flex;justify-content:center;gap:16px}
.fg--w-beatfish .bf-rival{display:grid;justify-items:center;gap:2px;margin:0;padding:6px 14px;border-radius:22px;background:#bfe6b0;border:3px solid #3f8f4a;color:var(--ink)}
.fg--w-beatfish .bf-animal{font-size:2.4rem;line-height:1.1}
.fg--w-beatfish .bf-sign{min-width:56px;border-radius:10px;border:3px solid #8a5a2b;background:#f6dfb3;color:var(--ink);font-size:2rem;font-weight:900;line-height:1.3;text-align:center}
.fg--w-beatfish .bf-creek{display:grid;grid-template-columns:repeat(3,minmax(76px,1fr));gap:10px;width:min(94vw,420px);padding:.8rem;border-radius:22px;background:#cfeefc;border:4px solid var(--c1)}
.fg--w-beatfish .bf-fish{display:grid;justify-items:center;gap:2px;min-height:96px;padding:6px 0;border-radius:30px;border:4px solid transparent;background:transparent;cursor:pointer}
.fg--w-beatfish .bf-fish[aria-pressed="true"]{border-color:#c99a00;border-style:dashed;background:#fff7c2;transform:translateY(-4px)}
.fg--w-beatfish .bf-face{font-size:2.1rem;line-height:1}
.fg--w-beatfish .bf-how{margin:0;color:var(--ink);font-weight:800;text-align:center}
.fg--w-beatfish .bf-path{display:flex;flex-wrap:wrap;justify-content:center;gap:3px;width:min(94vw,520px);margin:0;padding:0;list-style:none}
.fg--w-beatfish .bf-stone{display:grid;place-items:center;width:34px;height:34px;border-radius:50%;background:#d9d4cb;color:var(--ink);font-weight:900}
`;

/** Beat the Number: tap every fish whose number is bigger than the otter's (and the beaver's); tap again to let it go. */
export function BeatFishGame({ scene, outcome, onAnswer }: SceneRendererProps<BeatFishData>) {
  useGameStyles("w-beatfish", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { rivals, fish, path, words, skin, ui } = scene;
  const [picked, setPicked] = useState<number[]>([]);

  const tap = (n: number) => {
    const off = picked.includes(n);
    setPicked((old) => (off ? old.filter((p) => p !== n) : [...old, n]));
    announce(`${off ? words.removed : words.added} ${words.fish} ${String(n)}`);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-beatfish">
      <p className="bf-rule">{words.rule}</p>
      <div className="bf-bank">
        {rivals.map((n, i) => (
          <p key={i} className="bf-rival">
            <span className="bf-animal" role="img" aria-label={i === 0 ? words.otter : words.beaver}>
              {i === 0 ? "🦦" : "🦫"}
            </span>
            <span className="bf-sign">{n}</span>
          </p>
        ))}
      </div>
      <div className="bf-creek" role="group" aria-label={words.creek}>
        {fish.map((n) => (
          <button
            key={n}
            type="button"
            className="bf-fish"
            aria-label={picked.includes(n) ? `${words.fish} ${String(n)}, ${words.picked}` : `${words.fish} ${String(n)}`}
            aria-pressed={picked.includes(n)}
            disabled={locked}
            onClick={() => tap(n)}
          >
            <span className="bf-face" aria-hidden="true">
              🐟
            </span>
            <span className="bf-sign">{n}</span>
          </button>
        ))}
      </div>
      <p className="bf-how">{words.how}</p>
      {path && (
        <ol className="bf-path" aria-label={words.path}>
          {Array.from({ length: FISH_MAX + 1 }, (_, n) => (
            <li key={n} className="bf-stone">
              {n}
            </li>
          ))}
        </ol>
      )}
      <button type="button" className="fg-go" disabled={locked} onClick={() => send(judgeFish(rivals, fish, picked))}>
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
