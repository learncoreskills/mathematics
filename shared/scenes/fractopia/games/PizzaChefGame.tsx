import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { Frac, GameShell, useGameStyles, useSubmit } from "./GameShell.js";
import { wedge, wedgeMid } from "./geometry.js";
import type { PizzaChefGame as Data } from "./types.js";

const CSS = `
.fg--pizza-chef .pc-ticket{background:#fff;border:3px dashed var(--c1);border-radius:14px;padding:.4rem 1rem;display:flex;align-items:center;gap:.7rem;font-weight:800;transform-origin:top center;animation:pc-swing 2.4s ease-in-out infinite;box-shadow:0 5px 0 rgba(0,0,0,.12)}
.fg--pizza-chef .pc-ticket .big{font-size:1.5rem}
.fg--pizza-chef .pc-board{position:relative;transition:transform .7s cubic-bezier(.5,-.4,.4,1.3),opacity .7s}
.fg--pizza-chef .pc-board.served{transform:translateX(70%) rotate(18deg) scale(.7);opacity:0}
.fg--pizza-chef svg{width:min(62vw,250px);height:auto;filter:drop-shadow(0 7px 0 rgba(0,0,0,.16))}
.fg--pizza-chef .sl{fill:#ffd36b;stroke:#fff;stroke-width:3;transition:fill .2s}
.fg--pizza-chef .sl--on{fill:var(--c1)}
.fg--pizza-chef .crust{fill:none;stroke:#d98c3f;stroke-width:7}
.fg--pizza-chef g[role=button]{cursor:pointer}
.fg--pizza-chef g[role=button]:hover .sl{fill:#ffc23a}
.fg--pizza-chef g[role=button]:hover .sl--on{fill:var(--c1)}
.fg--pizza-chef .top{animation:fg-pop .35s ease backwards;font-size:22px}
.fg--pizza-chef .pc-bar{display:flex;gap:3px;width:min(86vw,420px);height:84px;padding:4px;border-radius:14px;background:#7b4a2d;box-shadow:0 6px 0 rgba(0,0,0,.18)}
.fg--pizza-chef .pc-bar button{flex:1;border:0;border-radius:8px;background:#fff1d6;font-size:1.5rem;cursor:pointer;transition:background .2s,transform .15s}
.fg--pizza-chef .pc-bar button:hover{transform:translateY(-3px)}
.fg--pizza-chef .pc-bar button.on{background:var(--c1)}
@keyframes pc-swing{50%{transform:rotate(1.6deg)}}
`;

/** Pizza Chef: a customer orders n of d slices; tap slices to dress them, then serve. */
export function PizzaChefGame({ scene, outcome, onAnswer }: SceneRendererProps<Data>) {
  useGameStyles("pizza-chef", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [on, setOn] = useState<Set<number>>(new Set());
  const [served, setServed] = useState(false);
  const { d, n, skin, ui } = scene;

  function toggle(i: number) {
    if (locked) return;
    const next = new Set(on);
    if (next.has(i)) next.delete(i);
    else next.add(i);
    setOn(next);
    announce(`${next.size}/${d}`);
  }
  function serve() {
    setServed(true);
    send(String(on.size));
  }

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} game="pizza-chef">
      <div className="pc-ticket">
        <span>{ui["order"]}</span>
        <span className="big">
          <Frac n={n} d={d} />
        </span>
      </div>
      <div className={`pc-board${served ? " served" : ""}`}>
        {scene.shape === "pizza" ? (
          <svg viewBox="0 0 200 200" role="group" aria-label={ui["title"]}>
            {Array.from({ length: d }, (_, i) => {
              const a = i / d;
              const b = (i + 1) / d;
              const [x, y] = wedgeMid(a, b);
              return (
                <g
                  key={i}
                  role="button"
                  tabIndex={0}
                  aria-pressed={on.has(i)}
                  aria-label={`${ui["slice"]} ${i + 1}`}
                  onClick={() => toggle(i)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      toggle(i);
                    }
                  }}
                >
                  <path className={`sl${on.has(i) ? " sl--on" : ""}`} d={wedge(a, b)} />
                  {on.has(i) && (
                    <text className="top" x={x.toFixed(1)} y={(y + 8).toFixed(1)} textAnchor="middle">
                      {skin.treat}
                    </text>
                  )}
                </g>
              );
            })}
            <circle className="crust" cx="100" cy="100" r="92" />
          </svg>
        ) : (
          <div className="pc-bar" role="group" aria-label={ui["title"]}>
            {Array.from({ length: d }, (_, i) => (
              <button key={i} type="button" className={on.has(i) ? "on" : ""} aria-pressed={on.has(i)} aria-label={`${ui["slice"]} ${i + 1}`} onClick={() => toggle(i)}>
                {on.has(i) ? skin.treat : ""}
              </button>
            ))}
          </div>
        )}
      </div>
      <button type="button" className="fg-go" disabled={locked || on.size === 0} onClick={serve}>
        {ui["serve"]}
      </button>
      {region}
    </GameShell>
  );
}
