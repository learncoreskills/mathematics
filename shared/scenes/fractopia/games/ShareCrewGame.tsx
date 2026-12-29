import { useState, type CSSProperties } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "./GameShell.js";
import type { ShareCrewGame as Data } from "./types.js";

const CSS = `
.fg--share-crew .sc-bin{display:flex;align-items:center;gap:.6rem;font-weight:800}
.fg--share-crew .sc-bin .pile{display:flex;flex-wrap:wrap;gap:2px;max-width:min(70vw,360px);min-height:2rem;font-size:1.3rem;padding:.2rem .6rem;border-radius:14px;background:rgba(255,255,255,.7)}
.fg--share-crew .sc-plates{display:grid;grid-template-columns:repeat(auto-fit,minmax(92px,1fr));gap:.6rem;width:100%}
.fg--share-crew .sc-plate{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:.2rem;min-height:92px;border:3px solid #ece7ff;border-radius:18px;background:#faf8ff;font:inherit;color:var(--ink);padding:.4rem;cursor:pointer;transition:transform .15s,border-color .15s}
.fg--share-crew .sc-plate:hover:not(:disabled){transform:translateY(-4px)}
.fg--share-crew .sc-plate:disabled{cursor:default}
.fg--share-crew .sc-plate.pick{border-color:var(--color-purple,#7c4dff);background:#f1ebff}
.fg--share-crew .sc-plate .food{display:flex;flex-wrap:wrap;justify-content:center;gap:1px;font-size:1.25rem;min-height:1.6rem}
.fg--share-crew .sc-plate .food span{animation:sc-drop .35s cubic-bezier(.4,1.6,.5,1) backwards;animation-delay:calc(var(--r,0)*.25s + var(--i,0)*.06s)}
.fg--share-crew .sc-plate .num{font-size:.9rem;opacity:.7}
.fg--share-crew .sc-actions{display:flex;gap:.8rem;flex-wrap:wrap;justify-content:center}
@keyframes sc-drop{from{transform:translateY(-60px) scale(.5);opacity:0}}
`;

/** Share Crew: deal the treats round by round onto equal plates, then serve the plates the recipe asks for. */
export function ShareCrewGame({ scene, outcome, onAnswer }: SceneRendererProps<Data>) {
  useGameStyles("share-crew", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { total, groups, skin, ui } = scene;
  const each = total / groups;
  const [rounds, setRounds] = useState(0); // 0 = nothing dealt yet, else all of them
  const [picked, setPicked] = useState<Set<number>>(new Set());
  const dealt = rounds * groups;
  const done = rounds >= each && rounds > 0;

  function toggle(i: number) {
    if (locked || !done) return;
    const next = new Set(picked);
    if (next.has(i)) next.delete(i);
    else next.add(i);
    setPicked(next);
    announce(String(next.size * each));
  }

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} game="share-crew">
      <div className="sc-bin">
        <span aria-hidden="true">🧺</span>
        <span className="pile" aria-label={`${total - dealt}`}>
          {Array.from({ length: total - dealt }, (_, i) => (
            <span key={i} aria-hidden="true">
              {skin.treat}
            </span>
          ))}
        </span>
      </div>
      <div className="sc-plates" role="group" aria-label={ui["title"]}>
        {Array.from({ length: groups }, (_, i) => (
          <button
            key={i}
            type="button"
            className={`sc-plate${picked.has(i) ? " pick" : ""}`}
            disabled={locked || !done}
            aria-pressed={picked.has(i)}
            aria-label={`${ui["plate"]} ${i + 1}: ${rounds}`}
            onClick={() => toggle(i)}
            style={{ "--i": i } as CSSProperties}
          >
            <span className="food" aria-hidden="true">
              {Array.from({ length: rounds }, (_, r) => (
                <span key={r} style={{ "--r": r, "--i": i } as CSSProperties}>{skin.treat}</span>
              ))}
            </span>
            <span className="num" aria-hidden="true">
              {rounds}
            </span>
          </button>
        ))}
      </div>
      <p className="fg-hint">{done ? ui["pick"] : ui["deal"]}</p>
      <div className="sc-actions">
        {!done && (
          <button
            type="button"
            className="fg-go"
            disabled={locked}
            onClick={() => {
              setRounds(each);
              announce(`${ui["dealt"]} ${total}`);
            }}
          >
            {ui["dealBtn"]}
          </button>
        )}
        {done && (
          <button type="button" className="fg-go" disabled={locked || picked.size === 0} onClick={() => send(String(picked.size * each))}>
            {ui["serve"]}
          </button>
        )}
      </div>
      {region}
    </GameShell>
  );
}
