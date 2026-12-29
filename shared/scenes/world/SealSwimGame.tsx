import { useState, type CSSProperties } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { SealSwimGame as SealData } from "./types.js";

const CSS = `
.fg--w-seal .sw-sea{width:min(94vw,440px);aspect-ratio:1;border:4px solid var(--c1);border-radius:20px;background:linear-gradient(#e3f6ff,#bfe6fb);display:block}
.fg--w-seal .sw-swimmer{transform:translate(var(--to-x),var(--to-y));animation:sw-go 1.8s ease-in-out both}
.fg--w-seal .sw-leg1{animation-delay:2.2s}
@keyframes sw-go{0%,15%{transform:translate(var(--from-x),var(--from-y))}100%{transform:translate(var(--to-x),var(--to-y))}}
.fg--w-seal .sw-still{display:none}
@media (prefers-reduced-motion:reduce){.fg--w-seal .sw-swimmer{animation:none}.fg--w-seal .sw-still{display:inline}}
.fg--w-seal .sw-row{display:flex;flex-wrap:wrap;gap:.6rem;justify-content:center;width:min(94vw,520px)}
.fg--w-seal .sw-card{min-width:104px;min-height:54px;padding:.3rem .9rem;border:3px solid var(--c1);border-radius:14px;background:#fff;color:var(--ink);font-size:1.15rem;font-weight:800;cursor:pointer;box-shadow:0 4px 0 rgba(0,0,0,.2)}
.fg--w-seal .sw-card[aria-pressed="true"]{background:var(--c2);transform:translateY(3px);box-shadow:0 1px 0 rgba(0,0,0,.2)}
.fg--w-seal .sw-card:disabled{cursor:default}
.fg--w-seal .sw-again{min-height:48px;padding:.3rem 1.2rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
`;

/** Place of a line position (0..6) in the 360 × 360 sea, and across it (`off`, for the second swim's lane). */
function spot(side: SealData["side"], at: number, off: number): [number, number] {
  const along = 36 + at * 48;
  return side === "left" || side === "right" ? [along, 180 + off] : [180 + off, along];
}

/** A seal drawn nose to the right; mirrored when it faces left, so the nose is unmistakable on every device. */
function Seal({ facing, ghost }: { facing: "left" | "right"; ghost: boolean }) {
  return (
    <g transform={facing === "left" ? "scale(-0.75,0.75)" : "scale(0.75)"} opacity={ghost ? 0.3 : 1}>
      <path d="M-22 2 L-38 -12 L-34 3 L-38 16 Z" fill="#6b7a8f" />
      <ellipse cx="-4" cy="4" rx="24" ry="14" fill="#7d8da3" />
      <circle cx="18" cy="-4" r="14" fill="#7d8da3" />
      <ellipse cx="30" cy="0" rx="9" ry="7" fill="#c9d3df" />
      <circle cx="38" cy="-2" r="6" fill="#e8503a" stroke="#222" strokeWidth="2" />
      <circle cx="21" cy="-9" r="2.6" fill="#222" />
      <path d="M31 3 l11 3 M29 5 l9 7" stroke="#222" strokeWidth="1.2" />
      <path d="M-2 12 l8 12 l8 -4 l-6 -9 Z" fill="#6b7a8f" />
    </g>
  );
}

/** Move Match: watch the seal swim by the rock, then tap one word for its way and one word for the rock. */
export function SealSwimGame({ scene, outcome, onAnswer }: SceneRendererProps<SealData>) {
  useGameStyles("w-seal", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [chosen, setChosen] = useState<string[]>([]);
  const [run, setRun] = useState(0);
  const { side, legs, shelves, trail, words, ui } = scene;
  // Sea scenery: the game plays in a bay, not on the world's usual trail.
  const skin = { ...scene.skin, hero: "🦀", deco: ["🌊", "🐚", "🐟", "⭐", "🫧"] };
  const two = legs.length > 1;
  const flat = side === "left" || side === "right";
  const rock = spot(side, side === "left" || side === "top" ? 0 : 6, 0);
  const order = ["up", "down", "forwards", "backwards", "towards", "away"];

  // With one shelf per kind of word a tap replaces that shelf's choice; with one shelf the oldest choice makes room.
  const tap = (shelf: number, id: string, name: string): void => {
    if (chosen.includes(id)) {
      setChosen(chosen.filter((c) => c !== id));
      return;
    }
    const mine = shelves[shelf]!.cards.map((c) => c.id);
    setChosen(shelves.length > 1 ? [...chosen.filter((c) => !mine.includes(c)), id] : [...chosen, id].slice(-2));
    announce(name);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-seal">
      <svg key={run} className="sw-sea" viewBox="-16 -16 392 392" role="img" aria-label={words.sea}>
        <g transform={`translate(${rock[0]},${rock[1]})`} aria-label={words.rock}>
          <path d="M-30 22 L-22 -12 L-4 -26 L18 -18 L32 22 Z" fill="#8a7764" stroke="#4d4035" strokeWidth="3" />
        </g>
        {legs.map((leg, i) => {
          const off = two ? (i === 0 ? -46 : 46) : 0;
          const [fx, fy] = spot(side, leg.from, off);
          const [tx, ty] = spot(side, leg.to, off);
          const vars = { "--from-x": `${fx}px`, "--from-y": `${fy}px`, "--to-x": `${tx}px`, "--to-y": `${ty}px` } as CSSProperties;
          return (
            <g key={i} data-leg={i} data-from={leg.from} data-to={leg.to} data-facing={leg.facing}>
              <g className={trail ? undefined : "sw-still"}>
                <g transform={`translate(${fx},${fy})`}>
                  <Seal facing={leg.facing} ghost />
                </g>
                <line x1={fx} y1={fy} x2={tx} y2={ty} stroke="#2b6f9e" strokeWidth="4" strokeDasharray="3 10" strokeLinecap="round" />
              </g>
              <g className={`sw-swimmer sw-leg${i}`} style={vars}>
                <Seal facing={leg.facing} ghost={false} />
                {two ? (
                  <g transform="translate(0,-34)">
                    <circle r="13" fill="#fff" stroke="#2b6f9e" strokeWidth="3" />
                    <text textAnchor="middle" y="6" fontSize="17" fontWeight="800" fill="#123">
                      {i + 1}
                    </text>
                  </g>
                ) : null}
              </g>
            </g>
          );
        })}
      </svg>
      {two ? <p>{`1 = ${words.first} · 2 = ${words.then}`}</p> : null}
      {shelves.length > 1 && flat ? <p>{words.nose}</p> : null}
      <button type="button" className="sw-again" onClick={() => setRun(run + 1)}>
        {"🔁 "}
        {words.again}
      </button>
      {shelves.map((shelf, s) => (
        <div key={s} className="sw-row" role="group" aria-label={shelf.name}>
          {shelf.cards.map((c) => (
            <button key={c.id} type="button" className="sw-card" aria-pressed={chosen.includes(c.id)} disabled={locked} onClick={() => tap(s, c.id, c.name)}>
              {c.name}
            </button>
          ))}
        </div>
      ))}
      <button
        type="button"
        className="fg-go"
        disabled={locked || chosen.length !== 2}
        onClick={() => send([...chosen].sort((a, b) => order.indexOf(a) - order.indexOf(b)).join(","))}
      >
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
