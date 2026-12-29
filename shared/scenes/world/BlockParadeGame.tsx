import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { BlockParadeGame as BlockParadeData } from "./types.js";

const CSS = `
.fg--w-blockparade .bp-card{width:min(96vw,520px);padding:.6rem;border:4px solid var(--c1);border-radius:20px;background:#fff;display:flex;flex-direction:column;gap:.6rem;align-items:center}
.fg--w-blockparade .bp-street{width:100%;min-height:104px;display:flex;justify-content:center;align-items:flex-end;border-bottom:8px dashed var(--c2);overflow:hidden}
.fg--w-blockparade .bp-wagon{display:flex;gap:.3rem;margin:0;padding:.3rem .6rem 14px;list-style:none;position:relative;border-bottom:12px solid var(--c1);border-radius:10px;animation:bp-roll .5s ease-out}
.fg--w-blockparade .bp-wagon::before,.fg--w-blockparade .bp-wagon::after{content:"";position:absolute;bottom:-20px;width:18px;height:18px;border-radius:50%;background:var(--ink)}
.fg--w-blockparade .bp-wagon::before{left:8px}
.fg--w-blockparade .bp-wagon::after{right:8px}
.fg--w-blockparade .bp-wagon{margin-bottom:14px}
.fg--w-blockparade .bp-wagon svg{width:68px;height:68px;display:block}
.fg--w-blockparade .bp-row{display:flex;flex-wrap:wrap;justify-content:center;gap:.6rem}
.fg--w-blockparade .bp-graph{display:flex;justify-content:center;align-items:flex-end;gap:1rem}
.fg--w-blockparade .bp-col{display:flex;flex-direction:column;align-items:center;gap:.3rem}
.fg--w-blockparade .bp-stack{display:flex;flex-direction:column-reverse;gap:2px;width:64px;min-height:196px;margin:0;padding:0;list-style:none;border-bottom:4px solid var(--ink)}
.fg--w-blockparade .bp-block{height:20px;border:2px solid var(--ink);border-radius:4px;display:grid;place-items:center;font-size:.8rem;line-height:1}
.fg--w-blockparade .bp-red{background:#e5484d;color:#fff}
.fg--w-blockparade .bp-blue{background:#2b6fd6;color:#fff}
.fg--w-blockparade .bp-yellow{background:#ffd43b;color:#222}
.fg--w-blockparade .bp-add{width:64px;height:56px;border:3px solid var(--ink);border-radius:12px;font-size:1.4rem;font-weight:800;cursor:pointer;box-shadow:0 4px 0 rgba(0,0,0,.25)}
.fg--w-blockparade .bp-btn{min-height:52px;padding:.2rem 1rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
.fg--w-blockparade button:disabled{opacity:.5;cursor:default}
.fg--w-blockparade button:focus-visible{outline:4px solid var(--ink);outline-offset:2px}
@keyframes bp-roll{from{transform:translateX(120px);opacity:0}to{transform:none;opacity:1}}
@media (prefers-reduced-motion:reduce){.fg--w-blockparade .bp-wagon{animation:none}}
`;

const FILL = { red: "#e5484d", blue: "#2b6fd6", yellow: "#ffd43b", green: "#2f9e44" } as const;
const MARK = { red: "●", blue: "▲", yellow: "■", green: "✚" } as const;
/** Three body shapes, so that only the colour (and its belly sign) says which column a creature belongs to. */
const BODIES = [
  "M32 8C50 8 56 24 56 40S46 60 32 60 8 56 8 40 14 8 32 8Z",
  "M10 6L22 16H42L54 6V48Q54 60 42 60H22Q10 60 10 48Z",
  "M32 4C40 20 60 28 60 44S46 60 32 60 4 60 4 44 24 20 32 4Z",
];

function Critter({ colour, body }: { colour: keyof typeof FILL; body: number }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <path d={BODIES[body]} fill={FILL[colour]} stroke="#222" strokeWidth="2.5" />
      <circle cx="24" cy="28" r="6" fill="#fff" />
      <circle cx="40" cy="28" r="6" fill="#fff" />
      <circle cx="25" cy="29" r="3" fill="#222" />
      <circle cx="39" cy="29" r="3" fill="#222" />
      <text x="32" y="52" textAnchor="middle" fontSize="16" fill={colour === "yellow" ? "#222" : "#fff"}>
        {MARK[colour]}
      </text>
    </svg>
  );
}

/** Parade Blocks: wagons of creatures pass one at a time; stack one block per creature, in the column of its colour. */
export function BlockParadeGame({ scene, outcome, onAnswer }: SceneRendererProps<BlockParadeData>) {
  useGameStyles("w-blockparade", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { cols, wagons, names, words, skin, ui } = scene;
  const [at, setAt] = useState(0);
  const [history, setHistory] = useState<string[]>([]);
  const last = at === wagons.length - 1;
  const count = (id: string): number => history.filter((h) => h === id).length;

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-blockparade">
      <div className="bp-card">
        <div className="bp-street" role="group" aria-label={words.wagon}>
          <ul key={at} className="bp-wagon">
            {wagons[at]!.map((c, i) => (
              <li key={i} aria-label={names[c.colour]}>
                <Critter colour={c.colour} body={c.body} />
              </li>
            ))}
          </ul>
        </div>
        <div className="bp-row">
          <button
            type="button"
            className="bp-btn"
            disabled={locked || last}
            onClick={() => {
              setAt(at + 1);
              announce(`${words.wagon}: ${wagons[at + 1]!.map((c) => names[c.colour]).join(", ")}`);
            }}
          >
            {last ? `🏁 ${words.last}` : `${words.next} ▶`}
          </button>
        </div>
        <div className="bp-graph">
          {cols.map((col) => (
            <div key={col.id} className="bp-col" role="group" aria-label={col.name}>
              <ol className="bp-stack">
                {Array.from({ length: count(col.id) }, (_, i) => (
                  <li key={i} className={`bp-block bp-${col.id}`}>
                    <span aria-hidden="true">{col.mark}</span>
                  </li>
                ))}
              </ol>
              <button
                type="button"
                className={`bp-add bp-${col.id}`}
                aria-label={col.add}
                disabled={locked || count(col.id) >= 9}
                onClick={() => {
                  setHistory([...history, col.id]);
                  announce(col.add);
                }}
              >
                <span aria-hidden="true">{`+${col.mark}`}</span>
              </button>
            </div>
          ))}
        </div>
        <div className="bp-row">
          <button type="button" className="bp-btn" disabled={locked || history.length === 0} onClick={() => setHistory(history.slice(0, -1))}>
            {ui["undo"]}
          </button>
          <button
            type="button"
            className="bp-btn"
            disabled={locked || (at === 0 && history.length === 0)}
            onClick={() => {
              setAt(0);
              setHistory([]);
            }}
          >
            {words.restart}
          </button>
        </div>
      </div>
      <button type="button" className="fg-go" disabled={locked || !last || history.length === 0} onClick={() => send(cols.map((c) => `${c.id}${String(count(c.id))}`).join("-"))}>
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
