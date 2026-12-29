import { useState } from "react";

import { type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "./GameShell.js";
import { wedge } from "./geometry.js";
import type { FairInspectorGame as Data } from "./types.js";

const CSS = `
.fg--fair-inspector .fi-wrap{position:relative;display:grid;place-items:center}
.fg--fair-inspector svg{width:min(60vw,240px);height:auto;filter:drop-shadow(0 7px 0 rgba(0,0,0,.16))}
.fg--fair-inspector .sl{stroke:#fff;stroke-width:3}
.fg--fair-inspector .crust{fill:none;stroke:#d98c3f;stroke-width:7}
.fg--fair-inspector .knife{position:absolute;font-size:2.4rem;top:-6px;left:10%;animation:fi-slash 2.8s ease-in-out infinite;pointer-events:none}
.fg--fair-inspector .fi-bar{position:relative;display:flex;width:min(86vw,420px);height:84px;border-radius:14px;overflow:hidden;border:4px solid #7b4a2d;box-shadow:0 6px 0 rgba(0,0,0,.18)}
.fg--fair-inspector .fi-bar span{border-right:3px solid #fff;animation:fg-pop .5s ease backwards;display:grid;place-items:center;font-size:1.6rem}
.fg--fair-inspector .fi-bar span:last-child{border-right:0}
.fg--fair-inspector .fi-stamps{display:flex;gap:1rem;flex-wrap:wrap;justify-content:center}
.fg--fair-inspector .stamp{min-width:130px;min-height:60px;border:4px solid;border-radius:12px;font-size:1.25rem;font-weight:900;letter-spacing:.04em;text-transform:uppercase;background:#fff;cursor:pointer;transform:rotate(-3deg);transition:transform .15s}
.fg--fair-inspector .stamp:hover:not(:disabled){transform:rotate(-3deg) scale(1.08)}
.fg--fair-inspector .stamp.yes{color:#1f8a3b;border-color:#1f8a3b}
.fg--fair-inspector .stamp.no{color:#c4321f;border-color:#c4321f;transform:rotate(3deg)}
.fg--fair-inspector .stamp.hit{animation:fi-stamp .4s ease both}
.fg--fair-inspector .stamp:disabled:not(.hit){opacity:.5}
@keyframes fi-slash{0%,100%{transform:translate(0,0) rotate(-30deg)}50%{transform:translate(60%,40%) rotate(20deg)}}
@keyframes fi-stamp{0%{transform:scale(2) rotate(-12deg);opacity:.3}100%{transform:scale(1) rotate(-3deg);opacity:1}}
`;

const COLORS = ["#ffb347", "#ff8a65", "#f6d04d", "#f48fb1", "#a5d6a7", "#90caf9", "#ce93d8", "#ffcc80"];

/** Fair Cut Inspector: a knife slices the treat; stamp FAIR or NOT FAIR. */
export function FairInspectorGame({ scene, outcome, onAnswer }: SceneRendererProps<Data>) {
  useGameStyles("fair-inspector", CSS);
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [picked, setPicked] = useState<string | null>(null);
  const { skin, ui } = scene;
  const bounds = scene.cuts !== undefined ? [0, ...scene.cuts, 1] : Array.from({ length: scene.parts + 1 }, (_, i) => i / scene.parts);
  const count = bounds.length - 1;

  const pick = (id: "fair" | "unfair") => {
    if (locked) return;
    setPicked(id);
    send(id);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} game="fair-inspector">
      <div className="fi-wrap">
        {scene.shape === "pizza" ? (
          <svg viewBox="0 0 200 200" role="img" aria-label={ui["title"]}>
            {Array.from({ length: count }, (_, i) => (
              <path key={i} className="sl" fill={COLORS[i % COLORS.length]} d={wedge(bounds[i]!, bounds[i + 1]!)} />
            ))}
            <circle className="crust" cx="100" cy="100" r="92" />
          </svg>
        ) : (
          <div className="fi-bar" role="img" aria-label={ui["title"]}>
            {Array.from({ length: count }, (_, i) => (
              <span key={i} style={{ flex: `${bounds[i + 1]! - bounds[i]!} 1 0`, background: COLORS[i % COLORS.length], animationDelay: `${i * 0.12}s` }}>
                {skin.treat}
              </span>
            ))}
          </div>
        )}
        <span className="knife" aria-hidden="true">
          🔪
        </span>
      </div>
      <div className="fi-stamps" role="group" aria-label={ui["title"]}>
        <button type="button" className={`stamp yes${picked === "fair" ? " hit" : ""}`} disabled={locked} onClick={() => pick("fair")}>
          {ui["fair"]}
        </button>
        <button type="button" className={`stamp no${picked === "unfair" ? " hit" : ""}`} disabled={locked} onClick={() => pick("unfair")}>
          {ui["unfair"]}
        </button>
      </div>
    </GameShell>
  );
}
