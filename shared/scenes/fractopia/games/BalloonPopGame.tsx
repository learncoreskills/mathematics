import { useState, type CSSProperties } from "react";

import { type SceneRendererProps } from "@learncoreskills/activity-ui";

import { FracText, GameShell, useGameStyles, useSubmit } from "./GameShell.js";
import { wedge } from "./geometry.js";
import type { BalloonPopGame as Data } from "./types.js";

const CSS = `
.fg--balloon-pop .bp-pic svg{width:min(44vw,170px);height:auto;filter:drop-shadow(0 6px 0 rgba(0,0,0,.14))}
.fg--balloon-pop .bp-pic .sl{fill:#fff1d6;stroke:#fff;stroke-width:3}
.fg--balloon-pop .bp-pic .sl--on{fill:var(--c1)}
.fg--balloon-pop .bp-pic .crust{fill:none;stroke:#d98c3f;stroke-width:7}
.fg--balloon-pop .bp-bar{display:flex;gap:3px;width:min(80vw,360px);height:56px;padding:4px;border-radius:12px;background:#7b4a2d}
.fg--balloon-pop .bp-bar i{flex:1;border-radius:6px;background:#fff1d6}
.fg--balloon-pop .bp-bar i.on{background:var(--c1)}
.fg--balloon-pop .bp-sky{display:flex;flex-wrap:wrap;gap:.6rem 1rem;justify-content:center;align-items:flex-end;width:100%;min-height:140px;padding-top:.4rem}
.fg--balloon-pop .bp-balloon{position:relative;min-width:84px;min-height:92px;padding:.2rem .8rem .5rem;border:0;border-radius:50% 50% 48% 48% / 56% 56% 44% 44%;background:var(--b,var(--c1));color:#fff;font:inherit;font-size:1.25rem;font-weight:900;cursor:pointer;box-shadow:inset -8px -10px 0 rgba(0,0,0,.14),0 5px 0 rgba(0,0,0,.14);animation:bp-float var(--dur,3s) ease-in-out infinite;animation-delay:var(--del,0s);display:grid;place-items:center;text-shadow:0 2px 0 rgba(0,0,0,.25)}
.fg--balloon-pop .bp-balloon::after{content:"";position:absolute;left:50%;top:100%;width:2px;height:22px;background:rgba(0,0,0,.35)}
.fg--balloon-pop .bp-balloon:hover:not(:disabled){filter:brightness(1.1)}
.fg--balloon-pop .bp-balloon.pop{animation:bp-pop .35s ease forwards}
.fg--balloon-pop .bp-balloon:disabled:not(.pop){opacity:.6;animation-play-state:paused}
@keyframes bp-float{0%,100%{transform:translateY(0) rotate(-2deg)}50%{transform:translateY(-12px) rotate(2deg)}}
@keyframes bp-pop{40%{transform:scale(1.4)}100%{transform:scale(0);opacity:0}}
`;

const COLORS = ["#e8553a", "#2f9a4b", "#3b7be0", "#c43bd0", "#e0a31a", "#0f9d8a"];

/** Balloon Pop: balloons float up with answers; pop the right one. */
export function BalloonPopGame({ scene, outcome, onAnswer }: SceneRendererProps<Data>) {
  useGameStyles("balloon-pop", CSS);
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [popped, setPopped] = useState<string | null>(null);
  const { picture, skin, ui } = scene;

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} game="balloon-pop">
      {picture !== undefined && (
        <div className="bp-pic">
          {picture.kind === "pizza" && (
            <svg viewBox="0 0 200 200" role="img" aria-label={`${picture.shaded}/${picture.parts}`}>
              {Array.from({ length: picture.parts }, (_, i) => (
                <path key={i} className={`sl${i < picture.shaded ? " sl--on" : ""}`} d={wedge(i / picture.parts, (i + 1) / picture.parts)} />
              ))}
              <circle className="crust" cx="100" cy="100" r="92" />
            </svg>
          )}
          {picture.kind === "bar" && (
            <div className="bp-bar" role="img" aria-label={`${picture.shaded}/${picture.parts}`}>
              {Array.from({ length: picture.parts }, (_, i) => (
                <i key={i} className={i < picture.shaded ? "on" : ""} />
              ))}
            </div>
          )}
          {picture.kind === "line" && (
            <div className="bp-bar" role="img" aria-label={`${picture.shaded}/${picture.parts}`} style={{ background: "#bfe9ff" }}>
              {Array.from({ length: picture.parts * (picture.max ?? 1) }, (_, i) => (
                <i key={i} className={i + 1 === picture.shaded ? "on" : ""} style={{ background: i + 1 === picture.shaded ? undefined : "#fff" }}>
                  {i + 1 === picture.shaded ? "🐸" : ""}
                </i>
              ))}
            </div>
          )}
        </div>
      )}
      <div className="bp-sky" role="group" aria-label={ui["title"]}>
        {scene.options.map((o, i) => (
          <button
            key={o.id}
            type="button"
            className={`bp-balloon${popped === o.id ? " pop" : ""}`}
            style={{ "--b": COLORS[i % COLORS.length], "--dur": `${2.6 + (i % 3) * 0.5}s`, "--del": `${-i * 0.7}s` } as CSSProperties}
            disabled={locked}
            onClick={() => {
              setPopped(o.id);
              send(o.id);
            }}
          >
            <FracText text={o.label} />
          </button>
        ))}
      </div>
    </GameShell>
  );
}
