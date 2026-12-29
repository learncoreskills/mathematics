import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { FrogPondGame as FrogData } from "./types.js";

const CSS = `
.fg--w-frog .fr-sum{display:flex;flex-wrap:wrap;justify-content:center;align-items:flex-start;gap:.4rem;margin:0;padding:.5rem .8rem;border-radius:18px;background:#fff;border:4px solid var(--c1);color:var(--ink);font-weight:900;font-size:1.8rem}
.fg--w-frog .fr-part{display:grid;justify-items:center;min-width:62px}
.fg--w-frog .fr-part small{font-size:.75rem}
.fg--w-frog .fr-gap{border:3px dashed var(--c1);border-radius:12px;min-width:52px;text-align:center}
.fg--w-frog .fr-water{padding:.6rem;border-radius:24px;background:#bfe6f5;border:4px solid var(--c1)}
.fg--w-frog .fr-grid{display:grid;grid-template-columns:repeat(5,56px);gap:.35rem;justify-content:center}
.fg--w-frog .fr-pad{position:relative;width:56px;height:52px;padding:0;display:grid;place-items:center;align-content:center;border-radius:50%;border:3px solid #2f7d3a;background:#8fd27f;color:#123;font-weight:900;font-size:1rem;line-height:1}
.fg--w-frog button.fr-pad{cursor:pointer}
.fg--w-frog .fr-pad[aria-pressed="true"]{outline:4px solid var(--c2);outline-offset:1px}
.fg--w-frog .fr-icon{font-size:1.4rem}
.fg--w-frog .fr-far{display:flex;align-items:center;justify-content:center;gap:.6rem;width:min(86vw,420px)}
.fg--w-frog .fr-big{width:92px;height:80px;font-size:1.5rem}
.fg--w-frog .fr-wave{font-size:1.6rem;letter-spacing:.2rem;color:#1d6f96;font-weight:900}
.fg--w-frog .fr-land{animation:fg-pop .4s ease}
.fg--w-frog .fr-choices{display:grid;grid-template-columns:repeat(5,56px);gap:.4rem;justify-content:center}
.fg--w-frog .fr-num{min-height:48px;border-radius:14px;border:3px solid var(--c1);background:#fff;color:var(--ink);font-weight:900;font-size:1.2rem;cursor:pointer}
.fg--w-frog .fr-num[aria-pressed="true"]{background:var(--c2)}
.fg--w-frog .fr-say{margin:0;padding:.2rem .8rem;border-radius:12px;background:#fff;color:var(--ink);font-weight:800;text-align:center}
.fg--w-frog .fr-actions{display:flex;gap:.8rem;flex-wrap:wrap;justify-content:center}
.fg--w-frog .fr-undo{min-height:48px;padding:.3rem 1.2rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
`;

/** The pads whose numbers are written when only the landmarks are. */
const MARKS = [1, 5, 10, 11, 15, 20];

/** Frog Hop Gap: set the hop or the landing pad, then watch the frog jump. */
export function FrogPondGame({ scene, outcome, onAnswer }: SceneRendererProps<FrogData>) {
  useGameStyles("w-frog", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [set, setSet] = useState<number>();
  const { mode, pads, max, choices, start, words, skin, ui } = scene;

  const hop = mode === "hop" ? set : scene.hop;
  const flag = mode === "end" ? set : scene.flag;
  const land = locked && hop !== undefined ? start + hop : undefined;
  const frog = locked ? land : start;
  const placing = mode === "end";

  const choose = (n: number): void => {
    setSet(n);
    announce(`${placing ? words.pad : words.jump} ${n}`);
  };

  const icons = (n: number) => (
    <>
      {frog === n ? <span className={`fr-icon${locked ? " fr-land" : ""}`}>🐸</span> : null}
      {flag === n ? <span className="fr-icon">🚩</span> : null}
    </>
  );

  const part = (label: string, value: number | undefined, hidden: boolean) => (
    <span className="fr-part">
      <span className={hidden ? "fr-gap" : undefined}>{value ?? "?"}</span>
      <small>{label}</small>
    </span>
  );

  const bigPad = (value: number | undefined, icon: string) => (
    <span className="fr-pad fr-big">
      <span className="fr-icon">{icon}</span>
      <span>{value ?? "?"}</span>
    </span>
  );

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-frog">
      <p className="fr-sum">
        {part(words.start, start, false)}
        <span>+</span>
        {part(words.hop, hop, mode === "hop")}
        <span>=</span>
        {part(words.flag, flag, mode === "end")}
      </p>
      <div className="fr-water" role="group" aria-label={words.pond}>
        {pads === "none" ? (
          <div className="fr-far" aria-hidden="true">
            {bigPad(start, land === undefined ? "🐸" : "")}
            <span className="fr-wave">〰〰{land !== undefined && flag !== undefined && land < flag ? <span className="fr-land">🐸</span> : "〰"}</span>
            {bigPad(flag, land !== undefined && land === flag ? "🐸🚩" : "🚩")}
            {land !== undefined && flag !== undefined && land > flag ? <span className="fr-icon fr-land">🐸</span> : null}
          </div>
        ) : (
          <div className="fr-grid">
            {Array.from({ length: max }, (_, i) => i + 1).map((n) => {
              const written = pads === "all" || MARKS.includes(n) || n === start || n === flag;
              const face = (
                <span aria-hidden="true">
                  {icons(n)}
                  {written ? <span>{n}</span> : null}
                </span>
              );
              return placing ? (
                <button key={n} type="button" className="fr-pad" aria-label={`${words.pad} ${n}`} aria-pressed={set === n} disabled={locked} onClick={() => choose(n)}>
                  {face}
                </button>
              ) : (
                <span key={n} className="fr-pad">
                  {face}
                </span>
              );
            })}
          </div>
        )}
      </div>
      {land !== undefined ? <p className="fr-say fr-land">{`🐸 ${words.lands} ${land}`}</p> : <p className="fr-say">{words.pick}</p>}
      {!placing || pads === "none" ? (
        <div className="fr-choices" role="group" aria-label={words.pick}>
          {Array.from({ length: choices }, (_, i) => i + 1).map((n) => (
            <button key={n} type="button" className="fr-num" aria-label={`${placing ? words.pad : words.jump} ${n}`} aria-pressed={set === n} disabled={locked} onClick={() => choose(n)}>
              {n}
            </button>
          ))}
        </div>
      ) : null}
      <div className="fr-actions">
        <button type="button" className="fr-undo" disabled={locked || set === undefined} onClick={() => setSet(undefined)}>
          {ui["undo"]}
        </button>
        <button type="button" className="fg-go" disabled={locked || set === undefined} onClick={() => send(String(set))}>
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
