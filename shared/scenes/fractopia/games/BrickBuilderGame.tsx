import { useState, type CSSProperties } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { Frac, GameShell, useGameStyles, useSubmit } from "./GameShell.js";
import type { BrickBuilderGame as Data } from "./types.js";

const CSS = `
.fg--brick-builder .bb-goal{display:flex;align-items:center;gap:.6rem;font-size:1.3rem;font-weight:800;background:#fff;border-radius:999px;padding:.2rem 1rem;box-shadow:0 4px 0 rgba(0,0,0,.12)}
.fg--brick-builder .bb-site{position:relative;width:100%;padding:1.3rem .5rem .5rem;background:repeating-linear-gradient(90deg,rgba(255,255,255,.55) 0 calc(100%/var(--wholes)),rgba(255,255,255,.25) 0 calc(200%/var(--wholes)))}
.fg--brick-builder .bb-track{position:relative;height:62px;border-bottom:6px solid #7b4a2d}
.fg--brick-builder .bb-ghost{position:absolute;left:0;top:0;bottom:0;border:3px dashed var(--ink);border-radius:8px;background:rgba(255,255,255,.55);display:grid;place-items:center;font-size:.9rem;font-weight:800;opacity:.85}
.fg--brick-builder .bb-row{position:absolute;left:0;top:0;bottom:0;display:flex}
.fg--brick-builder .bb-brick{width:calc(100%/var(--cap));min-width:0;height:100%;border-radius:6px;background:var(--c1);border:2px solid rgba(255,255,255,.8);box-shadow:inset 0 -6px 0 rgba(0,0,0,.18);animation:bb-drop .35s cubic-bezier(.4,1.6,.5,1);display:grid;place-items:center;color:#fff;font-size:.75rem;font-weight:800}
.fg--brick-builder .bb-marks{display:flex;justify-content:space-between;font-size:.8rem;font-weight:800;opacity:.7;margin-top:.2rem}
.fg--brick-builder .bb-ctl{display:flex;align-items:center;gap:1rem}
.fg--brick-builder .bb-ctl output{font-size:1.6rem;font-weight:800;min-width:3ch;text-align:center}
.fg--brick-builder .bb-step{min-width:60px;min-height:60px;border-radius:16px;border:0;background:var(--c1);color:#fff;font-size:1.1rem;font-weight:800;cursor:pointer;box-shadow:0 5px 0 color-mix(in srgb,var(--c1) 45%,black)}
.fg--brick-builder .bb-step:disabled{opacity:.4;cursor:default}
@keyframes bb-drop{from{transform:translateY(-70px);opacity:0}}
`;

/** Brick Builder: lay equal bricks along the site until they are exactly as long as the target. */
export function BrickBuilderGame({ scene, outcome, onAnswer }: SceneRendererProps<Data>) {
  useGameStyles("brick-builder", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [count, setCount] = useState(0);
  const { unitD, target, cap, show, skin, ui } = scene;
  const wholes = cap / unitD;
  const style = { "--cap": cap, "--wholes": Math.max(1, Math.ceil(wholes)) } as CSSProperties;
  const targetW = ((target.n / target.d) * unitD) / cap;

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} game="brick-builder">
      {show !== "none" && (
        <p className="bb-goal">
          <span>{ui["goal"]}</span>
          <Frac n={target.n} d={target.d} />
        </p>
      )}
      <div className="bb-site" style={style}>
        <div className="bb-track">
          {show === "bar" && <div className="bb-ghost" style={{ width: `${targetW * 100}%` }} aria-hidden="true" />}
          <div className="bb-row" style={{ width: "100%" }} role="img" aria-label={`${count}/${unitD}`}>
            {Array.from({ length: count }, (_, i) => (
              <span key={i} className="bb-brick">
                <Frac n={1} d={unitD} />
              </span>
            ))}
          </div>
        </div>
        <div className="bb-marks" aria-hidden="true">
          <span>0</span>
          <span>{Number.isInteger(wholes) ? wholes : ""}</span>
        </div>
      </div>
      <div className="bb-ctl">
        <button
          type="button"
          className="bb-step"
          disabled={locked || count <= 0}
          aria-label={ui["less"]}
          onClick={() => {
            setCount(count - 1);
            announce(String(count - 1));
          }}
        >
          − <Frac n={1} d={unitD} />
        </button>
        <output aria-live="polite">{count}</output>
        <button
          type="button"
          className="bb-step"
          disabled={locked || count >= cap}
          aria-label={ui["more"]}
          onClick={() => {
            setCount(count + 1);
            announce(String(count + 1));
          }}
        >
          + <Frac n={1} d={unitD} />
        </button>
      </div>
      <button type="button" className="fg-go" disabled={locked || count === 0} onClick={() => send(String(count))}>
        {ui["lock"]}
      </button>
      {region}
    </GameShell>
  );
}
