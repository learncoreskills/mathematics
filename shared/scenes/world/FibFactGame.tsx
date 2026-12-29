import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { FibCard, FibStamp } from "../../world-games/fibfact.js";
import type { FibFactGame as FibFactData } from "./types.js";

const CSS = `
.fg--w-fibfact .ff-how{margin:0;text-align:center;font-weight:800;color:var(--ink)}
.fg--w-fibfact .ff-list{display:flex;flex-wrap:wrap;gap:.6rem;justify-content:center;list-style:none;margin:0;padding:0}
.fg--w-fibfact .ff-card{box-sizing:border-box;width:min(92vw,230px);display:flex;flex-direction:column;align-items:center;justify-content:space-between;gap:.4rem;padding:.5rem;border-radius:18px;border:4px solid var(--c1);background:#fff;color:var(--ink)}
.fg--w-fibfact .ff-card svg{width:168px;height:126px}
.fg--w-fibfact .ff-say{margin:0;padding:.35rem .5rem;border-radius:14px;background:color-mix(in srgb,var(--c2) 28%,white);font-weight:900;font-size:1.05rem;line-height:1.3;text-align:center}
.fg--w-fibfact .ff-stamps{display:flex;gap:.5rem}
.fg--w-fibfact .ff-stamp{min-width:82px;min-height:48px;padding:.2rem .6rem;border-radius:999px;border:3px solid var(--c1);background:#fff;color:var(--ink);font-weight:900;font-size:1rem;cursor:pointer}
.fg--w-fibfact .ff-stamp[aria-pressed="true"]{background:var(--c1);color:#fff;box-shadow:0 0 0 3px var(--c2)}
.fg--w-fibfact .ff-stamp:disabled{cursor:default}
.fg--w-fibfact .fg-go{align-self:center}
`;

const WATER = "#29b6f6";
const INK = "#37474f";
const PAINT = ["#e53935", "#1e88e5", "#fdd835"] as const;
const paint = (i: number): string => PAINT[i] ?? PAINT[0];

/** A straight-sided vessel `height` tall standing on `base`, with `level` eighths of water. */
function Vessel({ x, width, base, height, level, edge }: { x: number; width: number; base: number; height: number; level: number; edge: string }) {
  const water = (height * level) / 8;
  return (
    <g>
      {level > 0 ? <rect x={x} y={base - water} width={width} height={water} fill={WATER} /> : null}
      <path d={`M${x} ${base - height} V${base} H${x + width} V${base - height}`} fill="none" stroke={edge} strokeWidth="4" strokeLinejoin="round" />
      <path d={`M${x - 3} ${base - height} h6 M${x + width - 3} ${base - height} h6`} stroke={edge} strokeWidth="4" strokeLinecap="round" />
    </g>
  );
}

function Picture({ card, label }: { card: FibCard; label: string }) {
  const v = card.values;
  const three = v.length === 3;
  let art;
  if (card.topic === "fill") {
    art = (
      <g>
        <Vessel x={35} width={50} base={82} height={72} level={v[0] ?? 0} edge="#2e7d32" />
        {card.noun === "bucket" ? <path d="M35 14 C35 -4 85 -4 85 14" fill="none" stroke={INK} strokeWidth="2" /> : null}
        <path d="M24 46 H33 M87 46 H96" stroke={INK} strokeWidth="2" />
      </g>
    );
  } else if (card.topic === "length") {
    art = (
      <g>
        <path d="M10 6 V84" stroke={INK} strokeWidth="2" strokeDasharray="4 3" />
        {v.map((n, i) => (
          <rect key={i} x="11" y={(three ? 12 : 24) + i * (three ? 26 : 30)} width={n * 10} height="12" rx="3" fill={paint(i)} stroke={INK} strokeWidth="1.5" />
        ))}
      </g>
    );
  } else if (card.topic === "height") {
    art = (
      <g>
        <path d="M6 84 H114" stroke={INK} strokeWidth="3" />
        {v.map((n, i) => (
          <rect key={i} x={(three ? 16 : 32) + i * (three ? 34 : 36)} y={83 - n * 7.8} width="20" height={n * 7.8} fill={paint(i)} stroke={INK} strokeWidth="1.5" />
        ))}
      </g>
    );
  } else if (card.topic === "amount") {
    art = (
      <g>
        {v.map((n, i) => (
          <g key={i}>
            <Vessel x={(three ? 10 : 24) + i * (three ? 37 : 46)} width={26} base={76} height={64} level={n} edge={INK} />
            <rect x={(three ? 10 : 24) + i * (three ? 37 : 46)} y="81" width="26" height="7" fill={paint(i)} stroke={INK} strokeWidth="1" />
          </g>
        ))}
      </g>
    );
  } else {
    const tilt = Math.sign((v[0] ?? 0) - (v[1] ?? 0)) * 15;
    art = (
      <g>
        <path d="M60 46 L46 86 H74 Z" fill="#8d6e63" />
        <path d={`M22 ${46 + tilt} L98 ${46 - tilt}`} stroke={INK} strokeWidth="5" strokeLinecap="round" />
        {[22, 98].map((x, i) => (
          <rect key={x} x={x - 14} y={(i === 0 ? 46 + tilt : 46 - tilt) - 27} width="28" height="24" fill={paint(i)} stroke={INK} strokeWidth="2" />
        ))}
      </g>
    );
  }
  return (
    <svg viewBox="0 0 120 90" role="img" aria-label={label}>
      {art}
    </svg>
  );
}

/** Fib or Fact: stamp the parrot's sentence under each picture, then check them all together. */
export function FibFactGame({ scene, outcome, onAnswer }: SceneRendererProps<FibFactData>) {
  useGameStyles("w-fibfact", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { cards, words, skin, ui } = scene;
  const [stamps, setStamps] = useState<(FibStamp | null)[]>(() => cards.map(() => null));

  /** What the picture shows, without any of the words being judged. */
  const describe = (card: FibCard): string => {
    const names = [words.r, words.b, words.y];
    if (card.topic === "fill") return `${words.water}: ${String(card.values[0] ?? 0)}/8`;
    if (card.topic === "weight") {
      const [a = 0, b = 0] = card.values;
      if (a === b) return words.level;
      return `${words.r}: ${a > b ? words.down : words.up}, ${words.b}: ${a > b ? words.up : words.down}`;
    }
    return card.values.map((n, i) => `${names[i] ?? ""}: ${String(n)}`).join(", ");
  };

  const stamp = (at: number, value: FibStamp): void => {
    if (locked) return;
    setStamps(stamps.map((s, i) => (i === at ? value : s)));
    announce(`${words.card} ${at + 1}: ${words[value]}`);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-fibfact">
      <p className="ff-how">{words.how}</p>
      <ol className="ff-list">
        {cards.map((card, i) => (
          <li key={i} className="ff-card">
            <Picture card={card} label={describe(card)} />
            <p className="ff-say">
              <span aria-hidden="true">🦜 </span>
              {card.says}
            </p>
            <div className="ff-stamps" role="group" aria-label={`${words.card} ${i + 1}`}>
              {(["fact", "fib"] as const).map((value) => (
                <button key={value} type="button" className="ff-stamp" aria-label={`${words[value]} ${i + 1}`} aria-pressed={stamps[i] === value} disabled={locked} onClick={() => stamp(i, value)}>
                  <span aria-hidden="true">{value === "fact" ? "✔ " : "✘ "}</span>
                  {words[value]}
                </button>
              ))}
            </div>
          </li>
        ))}
      </ol>
      <button type="button" className="fg-go" disabled={locked || stamps.includes(null)} onClick={() => send(stamps.join(","))}>
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
