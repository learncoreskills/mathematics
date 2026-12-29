import { useEffect, useState, type CSSProperties } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import type { BeltMoney } from "../../world-games/coinBelt.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { CoinBeltGame as CoinBeltData } from "./types.js";

const CSS = `
.fg--w-coinbelt .cb-call{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:.5rem;margin:0;padding:0;list-style:none}
.fg--w-coinbelt .cb-name{padding:.4rem .9rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;font-size:1.15rem}
.fg--w-coinbelt .cb-name[aria-current="step"]{background:var(--c2);outline:3px solid var(--ink)}
.fg--w-coinbelt .cb-belt{position:relative;width:min(96vw,600px);height:112px;overflow:hidden;border:4px solid var(--c1);border-radius:18px;background:repeating-linear-gradient(90deg,#5d6470 0 22px,#737b88 22px 44px)}
.fg--w-coinbelt .cb-piece{position:absolute;top:8px;display:grid;place-items:center;width:108px;height:88px;padding:0;border:0;border-radius:16px;background:transparent;cursor:pointer;animation:cb-ride var(--dur) linear infinite}
.fg--w-coinbelt .cb-piece:focus-visible{outline:4px solid #fff}
.fg--w-coinbelt .cb-piece:disabled{opacity:.25;cursor:default}
@keyframes cb-ride{from{left:calc(max(100% + 116px, var(--n) * 116px) - 116px)}to{left:-116px}}
.fg--w-coinbelt .cb-still,.fg--w-coinbelt .cb-belt:has(:focus-visible){display:flex;flex-wrap:wrap;justify-content:center;gap:.3rem;height:auto;padding:.4rem}
.fg--w-coinbelt .cb-still .cb-piece,.fg--w-coinbelt .cb-belt:has(:focus-visible) .cb-piece{position:static;animation:none}
@media (prefers-reduced-motion:reduce){.fg--w-coinbelt .cb-belt{display:flex;flex-wrap:wrap;justify-content:center;gap:.3rem;height:auto;padding:.4rem}.fg--w-coinbelt .cb-piece{position:static;animation:none}}
.fg--w-coinbelt .cb-tray{display:flex;justify-content:center;align-items:center;gap:.5rem;width:min(96vw,420px);min-height:96px;border:4px dashed var(--c2);border-radius:18px;background:#fff}
.fg--w-coinbelt .cb-actions{display:flex;flex-wrap:wrap;justify-content:center;gap:.8rem}
.fg--w-coinbelt .cb-soft{min-height:48px;min-width:48px;padding:.3rem 1.1rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
.fg--w-coinbelt .cb-soft:disabled{opacity:.45;cursor:default}
`;

const COIN: Record<number, [r: number, fill: string, line: string]> = {
  1: [27, "#e59a6b", "#7a3512"],
  2: [31, "#e59a6b", "#7a3512"],
  5: [35, "#dfe5ec", "#48566a"],
  10: [39, "#ffd84a", "#7d5b00"],
};
const NOTE: Record<number, [fill: string, line: string]> = {
  5: ["#a9dcae", "#1f6b35"],
  10: ["#f8c3da", "#96275a"],
  20: ["#b5d5f7", "#1b4f87"],
};

/** A round metal coin or a flat paper note with its number on it. */
export function Cash({ money }: { money: BeltMoney }) {
  if (money.kind === "coin") {
    const [r, fill, line] = COIN[money.value]!;
    return (
      <svg viewBox="-42 -42 84 84" width="84" height="84" aria-hidden="true">
        <circle r={r} fill={fill} stroke={line} strokeWidth="4" />
        <circle r={r - 6} fill="none" stroke={line} strokeWidth="1.5" strokeDasharray="3 3" />
        <text y="1" textAnchor="middle" dominantBaseline="central" fontSize={r} fontWeight="900" fill={line}>
          {money.value}
        </text>
      </svg>
    );
  }
  const [fill, line] = NOTE[money.value]!;
  return (
    <svg viewBox="0 0 104 60" width="104" height="60" aria-hidden="true">
      <rect x="2" y="2" width="100" height="56" rx="4" fill={fill} stroke={line} strokeWidth="3" />
      <rect x="9" y="9" width="86" height="42" fill="none" stroke={line} strokeWidth="1.5" />
      <circle cx="22" cy="30" r="8" fill="none" stroke={line} strokeWidth="2" />
      <circle cx="82" cy="30" r="8" fill="none" stroke={line} strokeWidth="2" />
      <text x="52" y="31" textAnchor="middle" dominantBaseline="central" fontSize="28" fontWeight="900" fill={line}>
        {money.value}
      </text>
    </svg>
  );
}

function speak(text: string, lang: string): void {
  if (typeof window.speechSynthesis === "undefined" || typeof window.SpeechSynthesisUtterance === "undefined") return;
  const line = new window.SpeechSynthesisUtterance(text);
  line.lang = lang;
  line.rate = 0.85;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(line);
}

/** Coin Snap: hear the name of a coin or note and snap that piece off the moving belt. */
export function CoinBeltGame({ scene, outcome, onAnswer }: SceneRendererProps<CoinBeltData>) {
  useGameStyles("w-coinbelt", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { pieces, calls, pace, words, skin, ui } = scene;
  const [snapped, setSnapped] = useState<BeltMoney[]>([]);
  const [still, setStill] = useState(false);
  const full = snapped.length >= calls.length;
  const call = calls[Math.min(snapped.length, calls.length - 1)]!;

  useEffect(() => speak(call, words.lang), [call, words.lang]);

  const label = (m: BeltMoney): string => `${m.kind === "coin" ? words.coinPiece : words.notePiece} ${m.value}`;

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-coinbelt">
      <ol className="cb-call" aria-label={words.now}>
        {calls.map((name, i) => (
          <li key={name} className="cb-name" aria-current={i === snapped.length ? "step" : undefined}>
            {calls.length > 1 ? `${i + 1}. ${name}` : name}
          </li>
        ))}
      </ol>
      <div className={`cb-belt${still ? " cb-still" : ""}`} role="group" aria-label={words.belt} style={{ "--n": pieces.length, "--dur": `${pieces.length * pace}s` } as CSSProperties}>
        {pieces.map((m, i) => (
          <button
            key={m.id}
            type="button"
            className="cb-piece"
            style={{ animationDelay: `${-i * pace}s` }}
            aria-label={label(m)}
            disabled={locked || full || snapped.some((s) => s.id === m.id)}
            onClick={() => {
              setSnapped([...snapped, m]);
              announce(`${words.snapped} ${label(m)}`);
            }}
          >
            <Cash money={m} />
          </button>
        ))}
      </div>
      <div className="cb-tray" role="img" aria-label={`${words.tray}: ${snapped.map(label).join(", ")}`}>
        {snapped.map((m) => (
          <Cash key={m.id} money={m} />
        ))}
      </div>
      <div className="cb-actions">
        <button type="button" className="cb-soft" disabled={locked} onClick={() => speak(call, words.lang)}>
          {"🔊 "}
          {words.hear}
        </button>
        <button type="button" className="cb-soft" onClick={() => setStill(!still)}>
          {still ? words.move : words.pause}
        </button>
        <button type="button" className="cb-soft" disabled={locked || snapped.length === 0} onClick={() => setSnapped(snapped.slice(0, -1))}>
          {ui["undo"]}
        </button>
        <button type="button" className="fg-go" disabled={locked || !full} onClick={() => send(snapped.map((m) => m.id).join("."))}>
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
