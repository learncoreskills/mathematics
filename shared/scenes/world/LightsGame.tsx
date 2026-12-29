import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { LightPiece, LightsGame as LightsData } from "./types.js";

const CSS = `
.fg--w-lights .lt-lane{display:flex;flex-wrap:wrap;justify-content:center;align-items:stretch;gap:.4rem;width:min(94vw,540px);padding:.7rem .5rem;margin:0;list-style:none;border-radius:20px;background:#fff;border:4px solid var(--c1)}
.fg--w-lights .lt-beat{min-width:52px;min-height:62px;display:grid;place-items:center;align-content:center;border-radius:14px;background:color-mix(in srgb,var(--c1) 14%,white);font-size:1.9rem;line-height:1.1}
.fg--w-lights .lt-beat small{font-size:.7rem;font-weight:800;color:var(--ink)}
.fg--w-lights .lt-bar{width:2px;align-self:stretch;background:var(--c1);margin:0 .2rem}
.fg--w-lights .lt-target{display:flex;align-items:center;gap:.6rem;padding:.3rem 1rem;border-radius:999px;border:3px solid var(--c2);background:color-mix(in srgb,var(--c2) 25%,white);color:var(--ink);font-weight:800}
.fg--w-lights .lt-target span:first-child{font-size:2.2rem;line-height:1}
.fg--w-lights .lt-stage{display:flex;flex-wrap:wrap;justify-content:center;gap:.5rem;width:min(94vw,540px);padding:.8rem .5rem;border-radius:20px;background:#2d2a3e}
.fg--w-lights .lt-spot{width:58px;height:58px;border-radius:50%;border:4px solid #8a86a6;background:#44405c;color:#cfcce6;font:inherit;font-size:1.9rem;line-height:1;cursor:pointer;display:grid;place-items:center}
.fg--w-lights .lt-spot:hover:not(:disabled){transform:translateY(-3px)}
.fg--w-lights .lt-spot:disabled{cursor:default}
.fg--w-lights .lt-spot:focus-visible{outline:4px solid #fff;outline-offset:2px}
.fg--w-lights .lt-on{background:#fff6b8;border-color:var(--c2);box-shadow:0 0 14px 6px color-mix(in srgb,var(--c2) 70%,white);animation:fg-pop .3s ease}
.fg--w-lights .lt-actions{display:flex;gap:.8rem;flex-wrap:wrap;justify-content:center}
`;

function Beat({ beat, captions }: { beat: LightPiece; captions: boolean }) {
  return (
    <li className="lt-beat" aria-label={beat.name}>
      <span aria-hidden="true">{beat.emoji}</span>
      {captions ? <small aria-hidden="true">{beat.name}</small> : null}
    </li>
  );
}

/** Stage lights: read the band's beats, then light every dark spot where one instrument will play. */
export function LightsGame({ scene, outcome, onAnswer }: SceneRendererProps<LightsData>) {
  useGameStyles("w-lights", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { shown, target, spots, captions, pairs, words, skin, ui } = scene;
  const [lit, setLit] = useState<boolean[]>(() => Array.from({ length: spots }, () => false));

  const toggle = (i: number): void => {
    const on = !lit[i];
    setLit(lit.map((v, j) => (j === i ? on : v)));
    announce(`${words.spot} ${i + 1}: ${on ? words.lit : words.dark}`);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-lights">
      <ol className="lt-lane" aria-label={words.lane}>
        {shown.flatMap((b, i) => {
          const beat = <Beat key={`b${i}`} beat={b} captions={captions} />;
          return pairs && i % 2 === 1 && i < shown.length - 1 ? [beat, <li key={`bar${i}`} className="lt-bar" aria-hidden="true" />] : [beat];
        })}
      </ol>
      <p className="lt-target">
        <span aria-hidden="true">{target.emoji}</span>
        <span>{target.name}</span>
      </p>
      <div className="lt-stage" role="group" aria-label={words.stage}>
        {lit.map((on, i) => (
          <button
            key={i}
            type="button"
            className={`lt-spot${on ? " lt-on" : ""}`}
            aria-pressed={on}
            aria-label={`${words.spot} ${i + 1}: ${on ? words.lit : words.dark}`}
            disabled={locked}
            onClick={() => toggle(i)}
          >
            <span aria-hidden="true">{on ? target.emoji : ""}</span>
          </button>
        ))}
      </div>
      <div className="lt-actions">
        <button type="button" className="fg-go" disabled={locked || !lit.some(Boolean)} onClick={() => send(lit.map((v) => (v ? "x" : "o")).join(""))}>
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
