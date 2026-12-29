import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { OneStoneGame as OneStoneData } from "./types.js";

const CSS = `
.fg--w-onestone .os-card{display:flex;align-items:center;justify-content:center;gap:.5rem;margin:0;font-size:1.6rem;font-weight:800;color:var(--ink)}
.fg--w-onestone .os-bank{display:flex;align-items:flex-end;justify-content:center;gap:1rem;width:min(96vw,420px);min-height:270px;padding:.6rem;border-radius:20px;border-bottom:14px solid var(--c2);background:color-mix(in srgb,var(--c1) 14%,white)}
.fg--w-onestone .os-tower{display:flex;flex-direction:column-reverse;align-items:center;gap:2px}
.fg--w-onestone .os-stone{width:68px;height:19px;border-radius:45%;border:2px solid var(--ink);background:var(--c1)}
.fg--w-onestone .os-five{background:var(--c2)}
.fg--w-onestone .os-new{box-shadow:0 0 0 4px color-mix(in srgb,var(--c2) 70%,white)}
.fg--w-onestone .os-wrap{width:84px;height:120px;border-radius:14px;border:4px solid var(--ink);background:repeating-linear-gradient(45deg,var(--c2) 0 10px,#fff 10px 20px)}
.fg--w-onestone .os-sign{display:grid;justify-items:center;align-self:center;color:var(--ink)}
.fg--w-onestone .os-board{display:grid;place-items:center;min-width:84px;height:68px;border-radius:12px;border:5px solid var(--ink);background:#fff;font-size:2.4rem;font-weight:800}
.fg--w-onestone .os-post{width:10px;height:44px;background:var(--ink)}
.fg--w-onestone .os-row{display:flex;flex-wrap:wrap;justify-content:center;gap:.7rem}
.fg--w-onestone .os-move,.fg--w-onestone .os-plate{min-width:66px;min-height:60px;border-radius:14px;border:4px solid var(--c1);background:#fff;color:var(--ink);font-size:1.6rem;font-weight:800;cursor:pointer}
.fg--w-onestone .os-move{min-width:112px}
.fg--w-onestone button[aria-pressed="true"]{background:color-mix(in srgb,var(--c2) 50%,white)}
.fg--w-onestone button:disabled{opacity:.5}
`;

/** Tower Up, Tower Down: put one stone on or take one off, then hang the number that fits the tower. */
export function OneStoneGame({ scene, outcome, onAnswer }: SceneRendererProps<OneStoneData>) {
  useGameStyles("w-onestone", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { task, now, sign, plates, wrapped, words, skin, ui } = scene;
  /** The stones the child has put on (+1) or taken off (-1): never more than one. */
  const [step, setStep] = useState(0);
  const [hung, setHung] = useState<number | null>(null);
  const hangs = plates.length > 0;

  const change = (by: number) => {
    const next = Math.max(-1, Math.min(1, step + by));
    setStep(next);
    announce(next > 0 ? words.added : next < 0 ? words.taken : words.same);
  };

  // A wrapped tower shows only its top stone; the bundle looks the same whatever it holds.
  const loose = (wrapped ? 1 : now) + step;
  const card = task === "match" ? `🪧 ${String(now)} ➜ ${String(sign)}` : task === "more" ? "🪨 ⬆️ +1" : task === "less" ? "🪨 ⬇️ −1" : task === "undoMore" ? "🦦 +1 ↩️" : "🦦 −1 ↩️";
  const state = step > 0 ? words.added : step < 0 ? words.taken : words.same;

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-onestone">
      <p className="os-card" aria-hidden="true">
        {card}
      </p>
      <div className="os-bank">
        <div className="os-tower" role="img" aria-label={`${words.tower}: ${state}${wrapped ? `, ${words.wrapped}` : ""}`}>
          {wrapped && <span className="os-wrap" />}
          {Array.from({ length: loose }, (_, i) => (
            <span key={i} className={`os-stone${!wrapped && Math.floor(i / 5) % 2 === 1 ? " os-five" : ""}${step > 0 && i === loose - 1 ? " os-new" : ""}`} />
          ))}
        </div>
        <div className="os-sign" role="img" aria-label={`${words.sign} ${String(hung ?? sign)}`}>
          <span className="os-board">{hung ?? sign}</span>
          <span className="os-post" />
        </div>
      </div>
      <div className="os-row">
        <button type="button" className="os-move" aria-label={words.add} aria-pressed={step > 0} disabled={locked} onClick={() => change(1)}>
          ⬆️ 🪨
        </button>
        <button type="button" className="os-move" aria-label={words.take} aria-pressed={step < 0} disabled={locked} onClick={() => change(-1)}>
          ⬇️ 🪨
        </button>
      </div>
      {hangs && (
        <div className="os-row" role="group" aria-label={words.plates}>
          {plates.map((n) => (
            <button
              key={n}
              type="button"
              className="os-plate"
              aria-label={`${words.plate} ${String(n)}`}
              aria-pressed={hung === n}
              disabled={locked}
              onClick={() => {
                setHung(n);
                announce(`${words.sign} ${String(n)}`);
              }}
            >
              {n}
            </button>
          ))}
        </div>
      )}
      <button type="button" className="fg-go" disabled={locked || (hangs && hung === null)} onClick={() => send(`${step > 0 ? "add" : step < 0 ? "take" : "leave"}>${String(hung ?? sign)}`)}>
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
