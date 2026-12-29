import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { FracText, GameShell, useGameStyles, useSubmit } from "./GameShell.js";
import type { OvenMachineGame as Data } from "./types.js";

const CSS = `
.fg--oven-machine .ov-body{position:relative;width:min(92vw,420px);border-radius:22px;background:linear-gradient(180deg,#8d8d9b,#5f5f70);padding:.8rem;box-shadow:0 8px 0 rgba(0,0,0,.25);display:flex;flex-direction:column;align-items:center;gap:.6rem}
.fg--oven-machine .ov-door{width:100%;min-height:92px;border-radius:14px;background:#232333;display:grid;place-items:center;color:#ffe9a8;font-size:1.7rem;font-weight:800;border:4px solid #333;position:relative;overflow:hidden}
.fg--oven-machine .ov-door::after{content:"";position:absolute;inset:auto 0 0 0;height:30%;background:linear-gradient(0deg,rgba(255,140,40,.55),transparent);animation:ov-glow 2s ease-in-out infinite alternate}
.fg--oven-machine .ov-dials{display:flex;gap:1.2rem;align-items:center;justify-content:center}
.fg--oven-machine .ov-dial{display:flex;flex-direction:row;align-items:center;gap:.4rem}
.fg--oven-machine .ov-dial>button:nth-of-type(1){order:3}
.fg--oven-machine .ov-dial>button:nth-of-type(2){order:1}
.fg--oven-machine .ov-dial>.val{order:2}
.fg--oven-machine .ov-dial>.ov-big{order:4}
.fg--oven-machine .ov-frac{display:flex;flex-direction:column;align-items:center;gap:.4rem}
.fg--oven-machine .ov-dial .val{width:64px;height:64px;border-radius:50%;background:#fff;display:grid;place-items:center;font-size:1.9rem;font-weight:900;border:5px solid var(--c1);animation:ov-tick .25s ease}
.fg--oven-machine .ov-dial button{width:52px;min-height:40px;border:0;border-radius:10px;background:var(--c1);color:#fff;font-size:1.1rem;font-weight:900;cursor:pointer;box-shadow:0 4px 0 color-mix(in srgb,var(--c1) 45%,black)}
.fg--oven-machine .ov-dial button:disabled{opacity:.4;cursor:default}
.fg--oven-machine .ov-big{display:flex;gap:4px}
.fg--oven-machine .ov-big button{width:auto;min-width:46px;font-size:.8rem;padding:0 .3rem}
.fg--oven-machine .ov-bar{width:46px;height:4px;background:#fff;border-radius:2px}
.fg--oven-machine .ov-lbl{font-size:.8rem;font-weight:800;color:#fff}
.fg--oven-machine.baked .ov-door{animation:fg-pop .5s ease}
@keyframes ov-glow{to{opacity:.4}}
@keyframes ov-tick{from{transform:scale(1.18) rotate(-6deg)}}
`;

function Dial({ label, value, min, max, onChange, locked }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void; locked: boolean }) {
  return (
    <div className="ov-dial" role="group" aria-label={label}>
      <button type="button" disabled={locked || value >= max} aria-label={`${label} +`} onClick={() => onChange(value + 1)}>
        +
      </button>
      <span key={value} className="val" aria-live="polite">
        {value}
      </span>
      <button type="button" disabled={locked || value <= min} aria-label={`${label} −`} onClick={() => onChange(value - 1)}>
        −
      </button>
      {max > 20 && (
        <span className="ov-big">
          <button type="button" disabled={locked || value + 10 > max} aria-label={`${label} +10`} onClick={() => onChange(value + 10)}>
            +10
          </button>
          <button type="button" disabled={locked || value - 10 < min} aria-label={`${label} −10`} onClick={() => onChange(value - 10)}>
            −10
          </button>
        </span>
      )}
    </div>
  );
}

/** Oven Machine: read the recipe on the door, dial the result into the oven and bake. */
export function OvenMachineGame({ scene, outcome, onAnswer }: SceneRendererProps<Data>) {
  useGameStyles("oven-machine", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [w, setW] = useState(0);
  const [n, setN] = useState(scene.mode === "mixed" ? 0 : 1);
  const [d, setD] = useState(2);
  const { mode, skin, ui } = scene;

  const text = mode === "whole" ? String(w) : mode === "mixed" ? (n === 0 ? String(w) : `${w} ${n}/${d}`) : `${n}/${d}`;
  const change = (set: (v: number) => void) => (v: number) => {
    set(v);
    announce(text);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} game="oven-machine">
      <div className={`ov-body${outcome !== "pending" ? " baked" : ""}`}>
        <div className="ov-door" aria-label={scene.expr}>
          <span>
            {scene.expr.split(" ").map((tok, i) => (
              <span key={i}>
                {i > 0 ? " " : ""}
                <FracText text={tok} />
              </span>
            ))}
          </span>
        </div>
        <div className="ov-dials">
          {(mode === "whole" || mode === "mixed") && <Dial label={ui["whole"] ?? ""} value={w} min={0} max={scene.maxN} onChange={change(setW)} locked={locked} />}
          {mode !== "whole" && (
            <>
              <div className="ov-frac">
                <Dial label={ui["top"] ?? ""} value={n} min={0} max={scene.maxN} onChange={change(setN)} locked={locked} />
                <span className="ov-bar" aria-hidden="true" />
                <Dial label={ui["bottom"] ?? ""} value={d} min={2} max={scene.maxD} onChange={change(setD)} locked={locked} />
              </div>
            </>
          )}
        </div>
      </div>
      <button type="button" className="fg-go" disabled={locked} onClick={() => send(text)}>
        {ui["bake"]}
      </button>
      {region}
    </GameShell>
  );
}
