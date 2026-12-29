import { useState, type CSSProperties } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { FracText, GameShell, useGameStyles, useSubmit } from "./GameShell.js";
import type { FrogHopGame as Data } from "./types.js";

const CSS = `
.fg--frog-hop .fh-ask{font-size:1.4rem;font-weight:800;background:#fff;border-radius:999px;padding:.2rem 1rem;box-shadow:0 4px 0 rgba(0,0,0,.12)}
.fg--frog-hop .fh-pond{width:100%;overflow-x:auto;padding:1.6rem .8rem .2rem;border-radius:18px;background:linear-gradient(180deg,#bfe9ff,#7cc8ee);box-shadow:inset 0 -6px 0 rgba(0,0,0,.1)}
.fg--frog-hop .fh-line{position:relative;height:112px;min-width:var(--minw,320px);margin:0 16px}
.fg--frog-hop .pad{position:absolute;bottom:0;width:38px;margin-left:-19px;height:62px;border:0;background:transparent;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:2px;font:inherit;font-weight:800;color:#103a56;padding:0}
.fg--frog-hop .pad i{display:block;width:30px;height:15px;border-radius:50%;background:#3fae5a;box-shadow:0 3px 0 #1f7a38;transition:transform .2s,background .2s}
.fg--frog-hop .pad.whole i{width:36px;height:18px;background:#2f9a4b}
.fg--frog-hop button.pad{cursor:pointer}
.fg--frog-hop button.pad:hover i{transform:scale(1.2)}
.fg--frog-hop .pad.sel i{background:#ffd84a;box-shadow:0 3px 0 #b98700}
.fg--frog-hop .pad span{font-size:.8rem}
.fg--frog-hop .frog{position:absolute;bottom:34px;width:44px;margin-left:-22px;font-size:2rem;text-align:center;transition:left .45s cubic-bezier(.3,1.6,.5,1);animation:fh-idle 1.8s ease-in-out infinite}
.fg--frog-hop .frog.hop{animation:fh-jump .45s ease}
.fg--frog-hop .fh-choices{display:flex;flex-wrap:wrap;gap:.7rem;justify-content:center}
.fg--frog-hop .fh-bubble{min-width:84px;min-height:64px;border:4px solid var(--c1);border-radius:22px;background:#fff;font-size:1.3rem;font-weight:800;color:var(--ink);cursor:pointer;box-shadow:0 5px 0 rgba(0,0,0,.14);transition:transform .15s;animation:fg-pop .4s ease backwards}
.fg--frog-hop .fh-bubble:hover:not(:disabled){transform:translateY(-4px) scale(1.06)}
.fg--frog-hop .fh-bubble.hit{background:var(--c1);color:#fff}
@keyframes fh-idle{50%{transform:translateY(-3px)}}
@keyframes fh-jump{40%{transform:translateY(-34px) scale(1.15)}}
`;

function tickLabel(i: number, den: number): string {
  const whole = Math.floor(i / den);
  const rest = i % den;
  if (rest === 0) return String(whole);
  return whole === 0 ? `${rest}/${den}` : `${whole} ${rest}/${den}`;
}

/** Frog Hop: lily pads along a pond are a number line. Hop to a fraction, or name the pad the frog sits on. */
export function FrogHopGame({ scene, outcome, onAnswer }: SceneRendererProps<Data>) {
  useGameStyles("frog-hop", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [pos, setPos] = useState<number | null>(null);
  const [hopping, setHopping] = useState(false);
  const [hit, setHit] = useState<string | null>(null);
  const { den, max, skin, ui } = scene;
  const total = den * max;
  const hop = scene.mode === "hop";
  const at = hop ? (pos ?? 0) : (scene.marker ?? 0);
  const style = { "--minw": `${Math.max(300, (total + 1) * 38)}px` } as CSSProperties;

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} game="frog-hop">
      {hop && scene.ask !== undefined && (
        <p className="fh-ask">
          {ui["hopTo"]} <FracText text={scene.ask} />
        </p>
      )}
      <div className="fh-pond">
        <div className="fh-line" style={style}>
          <span className={`frog${hopping ? " hop" : ""}`} style={{ left: `${(at / total) * 100}%` }} aria-hidden="true">
            🐸
          </span>
          {Array.from({ length: total + 1 }, (_, i) => {
            const whole = i % den === 0;
            const showLabel = scene.labels === "all" || (scene.labels === "wholes" && whole);
            const left = { left: `${(i / total) * 100}%` } as CSSProperties;
            const cls = `pad${whole ? " whole" : ""}${pos === i ? " sel" : ""}`;
            const inner = (
              <>
                <i />
                {showLabel && <span>{tickLabel(i, den)}</span>}
              </>
            );
            return hop ? (
              <button
                key={i}
                type="button"
                className={cls}
                style={left}
                disabled={locked}
                aria-pressed={pos === i}
                aria-label={tickLabel(i, den)}
                onClick={() => {
                  setPos(i);
                  setHopping(true);
                  window.setTimeout(() => setHopping(false), 460);
                  announce(tickLabel(i, den));
                }}
              >
                {inner}
              </button>
            ) : (
              <span key={i} className={cls} style={left}>
                {inner}
              </span>
            );
          })}
        </div>
      </div>
      {hop ? (
        <button type="button" className="fg-go" disabled={locked || pos === null} onClick={() => pos !== null && send(String(pos))}>
          {ui["go"]}
        </button>
      ) : (
        <div className="fh-choices" role="group" aria-label={ui["title"]}>
          {(scene.choices ?? []).map((c, i) => (
            <button
              key={c.id}
              type="button"
              className={`fh-bubble${hit === c.id ? " hit" : ""}`}
              style={{ animationDelay: `${i * 0.08}s` }}
              disabled={locked}
              onClick={() => {
                setHit(c.id);
                send(c.id);
              }}
            >
              <FracText text={c.label} />
            </button>
          ))}
        </div>
      )}
      {region}
    </GameShell>
  );
}
