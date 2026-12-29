import { useState } from "react";
import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { NumeralTile } from "../../numerals/NumeralTile.js";
import { judgeSigns, type BeaverSign, type PaintedDigit } from "../../world-games/signfix.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { SignFixGame as SignFixData } from "./types.js";

const CSS = `
.fg--w-signfix .sf-creek{display:flex;flex-wrap:wrap;justify-content:center;gap:12px;width:min(96vw,640px);padding:12px 6px;border-radius:22px;background:#cfeefc;border:4px solid var(--c1)}
.fg--w-signfix .sf-sign{display:flex;flex-direction:column;align-items:center;gap:6px;margin:0;padding:8px;border:4px solid #8a5a2b;border-radius:16px;background:#e7c48f}
.fg--w-signfix .sf-board{display:flex;justify-content:center;gap:4px}
.fg--w-signfix .sf-digit{display:grid;place-items:center;min-width:60px;min-height:104px;padding:4px;border-radius:10px;border:3px solid #8a5a2b;background:#fffaf0;cursor:pointer}
.fg--w-signfix .sf-digit:focus-visible,.fg--w-signfix .sf-tool:focus-visible{outline:3px solid var(--ink);outline-offset:2px}
.fg--w-signfix .sf-digit:disabled{cursor:default}
.fg--w-signfix .sf-paint{display:block;line-height:0}
.fg--w-signfix .sf-paint--down{transform:scaleY(-1)}
.fg--w-signfix .numeral-stroke{fill:none;stroke:#1f4f8f;stroke-width:11;stroke-linecap:round;stroke-linejoin:round}
.fg--w-signfix .sf-frames{display:flex;gap:6px}
.fg--w-signfix .sf-frame{display:grid;grid-template-columns:repeat(5,11px);gap:2px;padding:3px;border-radius:6px;border:2px solid #5c3b1a;background:#fff}
.fg--w-signfix .sf-dot{width:11px;height:11px;border-radius:50%;box-sizing:border-box;border:1px solid #b9a48a}
.fg--w-signfix .sf-dot--on{background:#2f5d3a;border-color:#2f5d3a}
.fg--w-signfix .sf-tool{min-width:64px;min-height:48px;padding:0 14px;border-radius:999px;border:4px solid var(--c1);background:#fff;color:var(--ink);font-size:1.6rem;font-weight:900;cursor:pointer}
.fg--w-signfix .sf-tool:disabled{opacity:.45;cursor:default}
.fg--w-signfix .sf-how{margin:0;max-width:34rem;color:var(--ink);font-weight:800;text-align:center}
`;

/** The dots of `value`, in boxes of ten. */
function Dots({ value }: { value: number }) {
  return (
    <span className="sf-frames" aria-hidden="true">
      {Array.from({ length: Math.ceil(value / 10) }, (_, f) => (
        <span key={f} className="sf-frame">
          {Array.from({ length: 10 }, (_, i) => (
            <span key={i} className={f * 10 + i < value ? "sf-dot sf-dot--on" : "sf-dot"} />
          ))}
        </span>
      ))}
    </span>
  );
}

/** Beaver's Signs: flip, turn over or swap the painted digits until every sign matches its dots. */
export function SignFixGame({ scene, outcome, onAnswer }: SceneRendererProps<SignFixData>) {
  useGameStyles("w-signfix", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { tool, words, skin, ui } = scene;
  const [signs, setSigns] = useState<BeaverSign[]>(scene.signs);

  const change = (at: number, digits: (now: PaintedDigit[]) => PaintedDigit[], said: string) => {
    setSigns(signs.map((s, i) => (i === at ? { ...s, digits: digits(s.digits) } : s)));
    announce(`${words.sign} ${String(at + 1)}: ${said}`);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-signfix">
      <div className="sf-creek">
        {signs.map((s, i) => {
          const name = `${words.sign} ${String(i + 1)}`;
          return (
            <fieldset key={i} className="sf-sign" aria-label={`${name}: ${String(s.value)} ${words.dots}`}>
              <span className="sf-board">
                {s.digits.map((p, k) => (
                  <button
                    key={k}
                    type="button"
                    className="sf-digit"
                    aria-label={`${name}, ${words.digit} ${String(k + 1)}: ${words.flip}`}
                    disabled={locked}
                    onClick={() => change(i, (now) => now.map((q, n) => (n === k ? { ...q, h: !q.h } : q)), words.flip)}
                  >
                    <span className={p.v ? "sf-paint sf-paint--down" : "sf-paint"} data-down={p.v}>
                      <NumeralTile text={p.d} mirrored={p.h} size={88} />
                    </span>
                  </button>
                ))}
              </span>
              <Dots value={s.value} />
              {tool === "turn" && (
                <button type="button" className="sf-tool" aria-label={`${name}: ${words.turn}`} disabled={locked} onClick={() => change(i, (now) => now.map((q) => ({ ...q, v: !q.v })), words.turn)}>
                  ↕
                </button>
              )}
              {tool === "swap" && (
                <button type="button" className="sf-tool" aria-label={`${name}: ${words.swap}`} disabled={locked} onClick={() => change(i, (now) => [...now].reverse(), words.swap)}>
                  ⇄
                </button>
              )}
            </fieldset>
          );
        })}
      </div>
      <p className="sf-how">{words.how}</p>
      <button type="button" className="fg-go" disabled={locked} onClick={() => send(judgeSigns(scene.signs, signs))}>
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
