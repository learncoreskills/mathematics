import { useRef, useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { PicnicGame as PicnicData } from "./types.js";

const CSS = `
.fg--w-picnic .pn-say{margin:0;max-width:360px;font-size:1.1rem;font-weight:800;text-align:center}
.fg--w-picnic .pn-plate{width:min(94vw,340px);box-sizing:border-box;padding:.4rem;border:3px solid var(--ink);border-radius:22px;background:#fff6cf;text-align:center}
.fg--w-picnic .pn-top{display:flex;justify-content:center;align-items:center;gap:.6rem}
.fg--w-picnic .pn-face{font-size:2.4rem;line-height:1.1}
.fg--w-picnic .pn-card{display:flex;align-items:center;gap:.5rem;min-height:56px;padding:0 .7rem;border:3px solid var(--c1);border-radius:12px;background:#fff;color:#222;font-size:2.2rem;font-weight:900}
.fg--w-picnic .pn-dots{display:grid;grid-template-columns:repeat(5,12px);gap:3px}
.fg--w-picnic .pn-dots i{width:12px;height:12px;border-radius:50%;background:#222}
.fg--w-picnic .pn-bell{font-size:1.8rem}
.fg--w-picnic .pn-nuts{display:grid;grid-template-columns:repeat(5,48px);grid-auto-rows:48px;justify-content:center;min-height:48px;margin:.3rem 0}
.fg--w-picnic button.pn-nut{width:48px;height:48px;padding:6px;border:0;background:transparent;cursor:pointer}
.fg--w-picnic button.pn-nut:disabled{cursor:default}
.fg--w-picnic button.pn-add{display:inline-flex;align-items:center;justify-content:center;gap:.4rem;min-width:130px;min-height:56px;border:3px solid var(--c1);border-radius:14px;background:#fff;color:#222;font-size:1.7rem;font-weight:800;cursor:pointer;box-shadow:0 4px 0 rgba(0,0,0,.2)}
.fg--w-picnic button.pn-add:disabled{cursor:default;opacity:.45;box-shadow:none}
.fg--w-picnic .pn-add svg{width:32px;height:32px}
.fg--w-picnic .pn-nut svg{width:100%;height:100%}
`;

function Acorn() {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <path d="M7 13h18c0 9-4 14-9 17-5-3-9-8-9-17z" fill="#c98a3d" stroke="#5a3410" strokeWidth="1.5" />
      <path d="M4 14c0-6 5-9 12-9s12 3 12 9z" fill="#7a4a1c" stroke="#5a3410" strokeWidth="1.5" />
      <path d="M16 5V1" stroke="#5a3410" strokeWidth="2.5" fill="none" />
    </svg>
  );
}

/** Picnic Plates: share acorns from the pile until every plate holds the number on its card, then ring the bell. */
export function PicnicGame({ scene, outcome, onAnswer }: SceneRendererProps<PicnicData>) {
  useGameStyles("w-picnic", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { plates, dots, cap, words, skin, ui } = scene;
  const [counts, setCounts] = useState<number[]>(() => plates.map((p) => p.start));
  const addRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const change = (plate: number, by: 1 | -1) => {
    setCounts((now) => now.map((n, i) => (i === plate ? Math.max(0, Math.min(cap, n + by)) : n)));
    announce(by > 0 ? words.added : words.taken);
    // The tapped acorn is gone, so keyboard focus moves to that plate's add button.
    if (by < 0) addRefs.current[plate]?.focus();
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-picnic">
      <p className="pn-say">{words.say}</p>
      {plates.map((plate, p) => (
        <div key={p} className="pn-plate" role="group" aria-label={plate.words.plate}>
          <div className="pn-top">
            <span className="pn-face" aria-hidden="true">
              {plate.face}
            </span>
            <span className="pn-card" role="img" aria-label={`${plate.words.card} ${String(plate.want)}`}>
              <span aria-hidden="true">{plate.want}</span>
              {dots && (
                <span className="pn-dots" aria-hidden="true">
                  {Array.from({ length: plate.want }, (_, i) => (
                    <i key={i} />
                  ))}
                </span>
              )}
            </span>
            {outcome === "correct" && (
              <span className="pn-bell" aria-hidden="true">
                🔔
              </span>
            )}
          </div>
          <div className="pn-nuts">
            {Array.from({ length: counts[p] ?? 0 }, (_, i) => (
              <button key={i} type="button" className="pn-nut" aria-label={`${plate.words.take} ${String(i + 1)}`} disabled={locked} onClick={() => change(p, -1)}>
                <Acorn />
              </button>
            ))}
          </div>
          <button
            ref={(el) => {
              addRefs.current[p] = el;
            }}
            type="button"
            className="pn-add"
            aria-label={plate.words.add}
            disabled={locked || (counts[p] ?? 0) >= cap}
            onClick={() => change(p, 1)}
          >
            <span aria-hidden="true">➕</span>
            <Acorn />
          </button>
        </div>
      ))}
      <button type="button" className="fg-go" aria-label={words.check} disabled={locked} onClick={() => send(counts.join(","))}>
        <span aria-hidden="true">✅ </span>
        {words.check}
      </button>
      {region}
    </GameShell>
  );
}
