import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { FactGarageGame as FactGarageData } from "./types.js";

const CSS = `
.fg--w-factgarage .gr-card{position:relative;width:min(80vw,260px);height:170px;margin:0 auto}
.fg--w-factgarage .gr-card svg{position:absolute;inset:0;width:100%;height:100%}
.fg--w-factgarage .gr-num{position:absolute;width:56px;height:56px;border-radius:50%;display:grid;place-items:center;background:#fff;border:4px solid var(--c1);font-size:1.6rem;font-weight:800;color:var(--ink)}
.fg--w-factgarage .gr-top{left:50%;top:0;transform:translateX(-50%);background:var(--c2)}
.fg--w-factgarage .gr-left{left:0;bottom:0}
.fg--w-factgarage .gr-right{right:0;bottom:0}
.fg--w-factgarage .gr-hidden{border-style:dashed}
.fg--w-factgarage .gr-helper{text-align:center;font-size:1.35rem;font-weight:800;margin:0}
.fg--w-factgarage .gr-doors{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.6rem;width:min(94vw,440px);margin:0 auto}
.fg--w-factgarage .gr-door{min-height:84px;display:grid;place-items:center;align-content:center;gap:.2rem;border:4px solid var(--c1);border-radius:16px 16px 6px 6px;background:repeating-linear-gradient(#fff 0 12px,color-mix(in srgb,var(--c1) 18%,white) 12px 15px);color:var(--ink);font-size:1.3rem;font-weight:800;cursor:pointer}
.fg--w-factgarage .gr-door[aria-pressed="true"]{background:var(--c2);border-width:6px;box-shadow:inset 0 10px 0 var(--c1)}
.fg--w-factgarage .gr-door:disabled{cursor:default}
.fg--w-factgarage .gr-car{font-size:1.5rem;line-height:1;min-height:1.5rem}
.fg--w-factgarage .gr-actions{display:flex;justify-content:center}
`;

/** Fact Family Garage: a number triangle with one hidden part; open every door whose fact belongs, then check. */
export function FactGarageGame({ scene, outcome, onAnswer }: SceneRendererProps<FactGarageData>) {
  useGameStyles("w-factgarage", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [open, setOpen] = useState<string[]>([]);
  const { whole, parts, helper, doors, words, skin, ui } = scene;
  const [left = "?", right = "?"] = parts;

  const toggle = (id: string, text: string): void => {
    setOpen(open.includes(id) ? open.filter((x) => x !== id) : [...open, id]);
    announce(text);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-factgarage">
      <div className="gr-card" role="img" aria-label={`${words.triangle}: ${whole}, ${left}, ${right}`}>
        <svg viewBox="0 0 260 170" preserveAspectRatio="none" aria-hidden="true">
          <polygon points="130,28 232,142 28,142" fill="none" stroke="var(--c1)" strokeWidth="6" strokeLinejoin="round" />
        </svg>
        <span className="gr-num gr-top" aria-hidden="true">{whole}</span>
        <span className={`gr-num gr-left${left === "?" ? " gr-hidden" : ""}`} aria-hidden="true">{left}</span>
        <span className={`gr-num gr-right${right === "?" ? " gr-hidden" : ""}`} aria-hidden="true">{right}</span>
      </div>
      {helper === "" ? null : <p className="gr-helper">{helper}</p>}
      <div className="gr-doors" role="group" aria-label={words.doors}>
        {doors.map((d) => {
          const isOpen = open.includes(d.id);
          return (
            <button key={d.id} type="button" className="gr-door" aria-pressed={isOpen} aria-label={d.text} disabled={locked} onClick={() => toggle(d.id, d.text)}>
              <span aria-hidden="true">{d.text}</span>
              <span className="gr-car" aria-hidden="true">{isOpen ? "🏎️" : ""}</span>
            </button>
          );
        })}
      </div>
      <div className="gr-actions">
        <button
          type="button"
          className="fg-go"
          disabled={locked || open.length === 0}
          onClick={() => send(doors.filter((d) => open.includes(d.id)).map((d) => d.id).join(","))}
        >
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
