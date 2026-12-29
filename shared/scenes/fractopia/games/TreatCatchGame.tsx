import { useState, type CSSProperties } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { FracText, GameShell, useGameStyles, useSubmit } from "./GameShell.js";
import type { TreatCatchGame as Data } from "./types.js";

const CSS = `
.fg--treat-catch .tc-target{font-size:1.4rem;font-weight:800;background:#fff;border-radius:999px;padding:.2rem 1rem;box-shadow:0 4px 0 rgba(0,0,0,.12)}
.fg--treat-catch .tc-sky{position:relative;width:100%;min-height:230px;border-radius:18px;background:linear-gradient(180deg,rgba(255,255,255,.7),rgba(255,255,255,.2));display:grid;grid-template-columns:repeat(auto-fit,minmax(88px,1fr));gap:.6rem;padding:.8rem .6rem 1.2rem;align-content:space-around}
.fg--treat-catch .tc-item{position:relative;min-height:84px;border:0;background:transparent;font:inherit;font-weight:800;color:var(--ink);cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.1rem;animation:tc-float var(--dur,3.4s) ease-in-out infinite;animation-delay:var(--del,0s)}
.fg--treat-catch .tc-item .emo{font-size:2.3rem;filter:drop-shadow(0 4px 0 rgba(0,0,0,.14));transition:transform .2s}
.fg--treat-catch .tc-item .tag{background:#fff;border-radius:10px;padding:0 .5rem;font-size:1.1rem;box-shadow:0 3px 0 rgba(0,0,0,.12)}
.fg--treat-catch .tc-item:hover:not(:disabled) .emo{transform:scale(1.2) rotate(-6deg)}
.fg--treat-catch .tc-item.in{animation:none;opacity:.55;transform:translateY(34px) scale(.8);transition:transform .35s cubic-bezier(.4,1.5,.5,1),opacity .35s}
.fg--treat-catch .tc-item.in .tag{background:var(--c1);color:#fff}
.fg--treat-catch .tc-basket{font-size:2.2rem;display:flex;align-items:center;gap:.4rem;font-weight:800}
.fg--treat-catch .tc-basket output{font-size:1.2rem;background:var(--c1);color:#fff;border-radius:999px;min-width:2rem;text-align:center;padding:0 .5rem}
@keyframes tc-float{0%,100%{transform:translateY(-8px)}50%{transform:translateY(10px)}}
`;

/** Treat Catch: treats drift across the sky; tap every one that matches the target, then collect them in the basket. */
export function TreatCatchGame({ scene, outcome, onAnswer }: SceneRendererProps<Data>) {
  useGameStyles("treat-catch", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [caught, setCaught] = useState<Set<string>>(new Set());
  const { skin, ui } = scene;

  function toggle(id: string, label: string) {
    if (locked) return;
    const next = new Set(caught);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setCaught(next);
    announce(`${label}: ${next.has(id) ? ui["caught"] : ui["released"]}`);
  }

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} game="treat-catch">
      <p className="tc-target">
        {ui["catch"]} <FracText text={scene.target} />
      </p>
      <div className="tc-sky" role="group" aria-label={ui["title"]}>
        {scene.items.map((it, i) => (
          <button
            key={it.id}
            type="button"
            className={`tc-item${caught.has(it.id) ? " in" : ""}`}
            style={{ "--dur": `${2.8 + (i % 4) * 0.5}s`, "--del": `${-i * 0.6}s` } as CSSProperties}
            aria-pressed={caught.has(it.id)}
            disabled={locked}
            onClick={() => toggle(it.id, it.label)}
          >
            <span className="emo" aria-hidden="true">
              {skin.treat}
            </span>
            <span className="tag">
              <FracText text={it.label} />
            </span>
          </button>
        ))}
      </div>
      <div className="tc-basket">
        <span aria-hidden="true">🧺</span>
        <output aria-live="polite">{caught.size}</output>
      </div>
      <button type="button" className="fg-go" disabled={locked} onClick={() => send([...caught].sort().join(","))}>
        {ui["done"]}
      </button>
      {region}
    </GameShell>
  );
}
