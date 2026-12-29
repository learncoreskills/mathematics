import { useId, useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { SkyGateGame as GateData } from "./types.js";

const CSS = `
.fg--w-skygate .sg-gate{display:flex;justify-content:center;align-items:center;gap:10px;min-width:180px;padding:.3rem 1.2rem;border:8px solid #6b4423;border-bottom:0;border-radius:90px 90px 0 0;background:#fff6df;color:#1d1208;font-size:3.6rem;font-weight:900;line-height:1.1}
.fg--w-skygate .sg-then{font-size:1.8rem}
.fg--w-skygate .sg-cards{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;width:min(94vw,460px)}
.fg--w-skygate .sg-cards[data-mode="two"]{grid-template-columns:minmax(0,1fr)}
.fg--w-skygate .sg-card{display:flex;flex-direction:column;align-items:center;min-height:64px;padding:4px;border:5px solid #fff;border-radius:16px;background:#bfe9ff;color:#1d1208;font-weight:800;cursor:pointer}
.fg--w-skygate .sg-card[aria-pressed="true"]{border-color:#e08a00;background:#ffe27a}
.fg--w-skygate .sg-card:disabled{cursor:default}
.fg--w-skygate .sg-card svg{width:100%;height:auto}
.fg--w-skygate .sg-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.fg--w-skygate .sg-fly-join{animation:sg-join 1.8s ease-out both}
.fg--w-skygate .sg-fly-leave{animation:sg-leave 1.8s ease-in both}
@keyframes sg-join{from{transform:translateX(36px)}to{transform:translateX(0)}}
@keyframes sg-leave{from{transform:translateX(-46px)}to{transform:translateX(0)}}
@media (prefers-reduced-motion:reduce){.fg--w-skygate .sg-fly-join,.fg--w-skygate .sg-fly-leave{animation:none}}
.fg--w-skygate .sg-soft{min-height:48px;padding:.3rem 1.1rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
.fg--w-skygate .fg-go:disabled{opacity:.55}
.fg--w-skygate .sg-say{margin:0;font-weight:800;color:var(--ink);text-align:center}
`;

type Card = GateData["cards"][number];

/** A parrot sitting, seen from the front: it goes nowhere. */
function Perched({ x, y, size = 1 }: { x: number; y: number; size?: number }) {
  return (
    <g transform={`translate(${String(x)} ${String(y)}) scale(${String(size)})`}>
      <ellipse cx="0" cy="3" rx="9" ry="11" fill="#1f9d55" stroke="#0d4f2a" />
      <circle cx="0" cy="-9" r="8" fill="#e0392b" stroke="#7d160d" />
      <circle cx="-3" cy="-11" r="1.6" fill="#111" />
      <circle cx="3" cy="-11" r="1.6" fill="#111" />
      <path d="M-3 -7 L3 -7 L0 -1 Z" fill="#ffc400" />
    </g>
  );
}

/** A parrot in flight, beak to the left, with wind lines behind its tail. */
function Flyer() {
  return (
    <g>
      <path d="M12 0 L26 -5 L24 5 Z" fill="#1565c0" />
      <ellipse cx="0" cy="0" rx="15" ry="9" fill="#1f9d55" stroke="#0d4f2a" />
      <path d="M-4 -3 Q4 -22 14 -17 Q8 -8 7 -2 Z" fill="#1565c0" />
      <circle cx="-14" cy="-4" r="8" fill="#e0392b" stroke="#7d160d" />
      <circle cx="-16" cy="-6" r="1.6" fill="#111" />
      <path d="M-20 -7 L-30 -2 L-20 1 Z" fill="#ffc400" stroke="#7a5c00" />
      <path d="M29 -6 H38 M30 1 H42 M28 8 H37" stroke="#1d4e6b" strokeWidth="2" strokeLinecap="round" />
    </g>
  );
}

/** A branch with parrots on it, and parrots flying to it or away from it. */
function FlyPicture({ card, run }: { card: Card; run: number }) {
  const [before = 0, after = 0] = card.values;
  const join = after > before;
  const sitting = Math.min(before, after);
  const flying = Math.abs(after - before);
  return (
    <svg viewBox="0 0 200 120" aria-hidden="true">
      <g transform={card.side === "left" ? "translate(200 0) scale(-1 1)" : undefined}>
        <rect x="0" y="84" width="98" height="8" rx="4" fill="#6b4423" />
        <ellipse cx="6" cy="100" rx="14" ry="6" fill="#2f7d3a" />
        {Array.from({ length: sitting }, (_, i) => (
          <Perched key={i} x={14 + i * 23} y={70} />
        ))}
        <g key={run} className={`sg-fly-${join ? "join" : "leave"}`}>
          {Array.from({ length: flying }, (_, i) => (
            <g key={i} transform={`translate(${String(i % 2 === 0 ? 146 : 156)} ${String(flying === 1 ? 56 : 24 + i * (flying === 2 ? 56 : 36))})`}>
              <g transform={join ? undefined : "scale(-1 1)"}>
                <Flyer />
              </g>
            </g>
          ))}
        </g>
      </g>
    </svg>
  );
}

/** Still frames read from left to right: how many parrots are there at each moment. */
function Frames({ card }: { card: Card }) {
  const width = card.values.length * 115 - 25;
  return (
    <svg viewBox={`0 0 ${String(width)} 80`} aria-hidden="true">
      {card.values.map((n, f) => (
        <g key={f} transform={`translate(${String(f * 115)} 0)`}>
          <rect x="1" y="1" width="88" height="78" rx="8" fill="#fff" stroke="#1d4e6b" strokeWidth="2" />
          <path d="M5 36 H85 M5 70 H85" stroke="#6b4423" strokeWidth="3" />
          {Array.from({ length: n }, (_, i) => (
            <Perched key={i} x={14 + (i % 4) * 21} y={i < 4 ? 23 : 57} />
          ))}
          {f > 0 && <path d="M-21 36 H-12 V30 L-3 40 L-12 50 V44 H-21 Z" fill="#1d4e6b" />}
        </g>
      ))}
    </svg>
  );
}

/** Sky Gate: light every picture that fits the sign on the gate, then send it. Answer: the lit pictures' ids in order. */
export function SkyGateGame({ scene, outcome, onAnswer }: SceneRendererProps<GateData>) {
  useGameStyles("w-skygate", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { mode, gate, cards, words, skin, ui } = scene;
  const [lit, setLit] = useState<string[]>([]);
  const [run, setRun] = useState(0);
  const uid = useId();

  const toggle = (id: string, n: number): void => {
    if (locked) return;
    const on = !lit.includes(id);
    setLit(on ? [...lit, id].sort() : lit.filter((c) => c !== id));
    announce(`${words.picture} ${String(n)} ${on ? "✓" : "–"}`);
  };

  const line = (text: string, n: number): string => text.replace("#", String(n));
  const describe = ({ values }: Card): string => {
    const [before = 0, after = 0] = values;
    if (mode === "fly") return `${line(words.sit, Math.min(before, after))} ${line(after > before ? words.in : words.out, Math.abs(after - before))}`;
    return values.map((v, i) => line(i === 0 ? words.first : i === values.length - 1 && i > 1 ? words.last : words.next, v)).join(" ");
  };
  const sentence = ({ values }: Card): string => {
    const steps = values.slice(1).map((v, i) => `${v > values[i]! ? "+" : "−"} ${String(Math.abs(v - values[i]!))}`);
    return `${String(values[0])} ${steps.join(" ")} = ${String(values[values.length - 1])}`;
  };
  const gateName = gate.map((d) => (d === "join" ? words.plus : words.minus)).join(` ${words.then} `);

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-skygate">
      <div className="sg-gate" role="img" aria-label={`${words.gate}: ${gateName}`}>
        {gate.map((d, i) => (
          <span key={i}>
            {i > 0 && <span className="sg-then">➜ </span>}
            {d === "join" ? "+" : "−"}
          </span>
        ))}
      </div>
      <p className="sg-say">{words.how}</p>
      <div className="sg-cards" data-mode={mode}>
        {cards.map((card, i) => (
          <button
            key={card.id}
            type="button"
            className="sg-card"
            aria-label={`${words.picture} ${String(i + 1)}`}
            aria-describedby={`${uid}-${card.id}`}
            aria-pressed={lit.includes(card.id)}
            disabled={locked}
            onClick={() => toggle(card.id, i + 1)}
          >
            {mode === "fly" ? <FlyPicture card={card} run={run} /> : <Frames card={card} />}
            <span id={`${uid}-${card.id}`} className="sg-sr">
              {describe(card)}
            </span>
            {outcome === "correct" && lit.includes(card.id) && <span>{sentence(card)}</span>}
          </button>
        ))}
      </div>
      {mode === "fly" && (
        <button type="button" className="sg-soft" onClick={() => setRun(run + 1)}>
          {"🔁 "}
          {words.replay}
        </button>
      )}
      <button type="button" className="fg-go" disabled={locked || lit.length === 0} onClick={() => send(lit.join(""))}>
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
