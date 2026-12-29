import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { CritterPiece, CrittersGame as CrittersData } from "./types.js";

const CSS = `
.fg--w-critters .cr-row{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:center;gap:.8rem;width:min(96vw,640px);padding:.9rem .6rem;border-radius:22px;background:#fff;border:4px solid var(--c1)}
.fg--w-critters .cr-pick{width:112px;height:120px;padding:.2rem;display:flex;align-items:flex-end;justify-content:center;border-radius:20px;border:4px solid transparent;background:color-mix(in srgb,var(--c1) 12%,white);cursor:pointer;box-shadow:0 6px 0 rgba(0,0,0,.2);transition:transform .15s ease}
.fg--w-critters .cr-pick:hover:not(:disabled),.fg--w-critters .cr-pick:focus-visible{transform:translateY(-4px);border-color:var(--c1)}
.fg--w-critters .cr-pick:active:not(:disabled){transform:translateY(3px);box-shadow:0 2px 0 rgba(0,0,0,.2)}
.fg--w-critters .cr-pick:disabled{cursor:default}
.fg--w-critters .cr-pick:disabled:not(.cr-picked){opacity:.55}
.fg--w-critters .cr-picked{border-color:var(--c2);animation:fg-pop .3s ease}
.fg--w-critters .cr-pick svg{display:block}
`;

const FILL: Record<string, string> = { red: "#e5484d", blue: "#3b82f6", green: "#2fb344", yellow: "#f5c518" };

/** One little round critter, drawn in its colour, big or small, with or without spots. */
function Critter({ c }: { c: CritterPiece }) {
  const px = c.size === "small" ? 60 : 96;
  return (
    <svg viewBox="0 0 100 100" width={px} height={px} aria-hidden="true" focusable="false">
      <ellipse cx="36" cy="92" rx="11" ry="6" fill="#444" />
      <ellipse cx="64" cy="92" rx="11" ry="6" fill="#444" />
      <line x1="36" y1="24" x2="28" y2="9" stroke="#444" strokeWidth="3" strokeLinecap="round" />
      <line x1="64" y1="24" x2="72" y2="9" stroke="#444" strokeWidth="3" strokeLinecap="round" />
      <circle cx="28" cy="8" r="5" fill="#444" />
      <circle cx="72" cy="8" r="5" fill="#444" />
      <ellipse cx="50" cy="56" rx="40" ry="37" fill={FILL[c.colour] ?? "#999"} stroke="#444" strokeWidth="3" />
      {c.spots && (
        <g fill="rgba(0,0,0,.28)">
          <circle cx="21" cy="62" r="6" />
          <circle cx="79" cy="64" r="7" />
          <circle cx="50" cy="31" r="5" />
          <circle cx="62" cy="80" r="5" />
          <circle cx="36" cy="80" r="4" />
        </g>
      )}
      <circle cx="37" cy="50" r="9" fill="#fff" />
      <circle cx="63" cy="50" r="9" fill="#fff" />
      <circle cx="39" cy="52" r="4" fill="#222" />
      <circle cx="61" cy="52" r="4" fill="#222" />
      <path d="M40 66 Q50 76 60 66" stroke="#222" strokeWidth="3" fill="none" strokeLinecap="round" />
    </svg>
  );
}

/** Odd critter out: a row of critters that match in one way; tap the one that does not. */
export function CrittersGame({ scene, outcome, onAnswer }: SceneRendererProps<CrittersData>) {
  useGameStyles("w-critters", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [picked, setPicked] = useState("");
  return (
    <GameShell skin={scene.skin} title={scene.ui["title"] ?? ""} outcome={outcome} ui={scene.ui} game="w-critters">
      <div className="cr-row" role="group" aria-label={scene.words.row}>
        {scene.critters.map((c) => (
          <button
            key={c.id}
            type="button"
            className={`cr-pick${picked === c.id ? " cr-picked" : ""}`}
            disabled={locked}
            aria-label={c.name}
            onClick={() => {
              setPicked(c.id);
              announce(c.name);
              send(c.id);
            }}
          >
            <Critter c={c} />
          </button>
        ))}
      </div>
      {region}
    </GameShell>
  );
}
