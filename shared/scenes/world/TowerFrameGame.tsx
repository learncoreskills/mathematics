import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { TowerFrameGame as TowerData } from "./types.js";

const CSS = `
.fg--w-tower .tw-sign{display:flex;align-items:center;justify-content:center;gap:.6rem;margin:0;padding:.4rem 1.4rem;border-radius:16px;background:#fff;border:4px solid var(--c1);color:var(--ink);font-size:2.4rem;font-weight:900}
.fg--w-tower .tw-icon{display:inline-block;width:1.6rem;height:1.6rem;border-radius:6px;border:3px solid var(--ink);vertical-align:middle;flex:none}
.fg--w-tower .tw-icon-lit{background:#ffd84d}
.fg--w-tower .tw-icon-off{background:#3d4463}
.fg--w-tower .tw-frame{display:grid;grid-template-columns:repeat(5,minmax(48px,64px));gap:.45rem;padding:.7rem;border-radius:18px 18px 4px 4px;background:var(--c1);border-bottom:10px solid var(--ink)}
.fg--w-tower .tw-win{height:64px;min-width:48px;border-radius:10px;border:4px solid #fff;background:#3d4463;cursor:pointer;padding:0}
.fg--w-tower .tw-win:nth-child(-n+5){margin-bottom:.6rem}
.fg--w-tower .tw-on{background:#ffd84d;box-shadow:0 0 14px #ffd84d;animation:fg-pop .25s ease}
.fg--w-tower .tw-win:disabled{cursor:default}
.fg--w-tower .tw-ask{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:.5rem;margin:0;padding:.4rem 1rem;border-radius:14px;background:#fff;color:var(--ink);font-size:1.3rem;font-weight:800}
.fg--w-tower .tw-blank{min-width:52px;min-height:52px;border-radius:12px;border:3px dashed var(--c1);background:#fff;color:var(--ink);font-size:1.6rem;font-weight:900;cursor:pointer}
.fg--w-tower .tw-cards{display:flex;flex-wrap:wrap;gap:.45rem;justify-content:center;max-width:380px}
.fg--w-tower .tw-card{width:52px;height:56px;border-radius:12px;border:3px solid var(--c1);background:#fff;color:var(--ink);font-size:1.5rem;font-weight:900;cursor:pointer;box-shadow:0 4px 0 rgba(0,0,0,.2)}
.fg--w-tower .tw-card[aria-pressed="true"]{background:var(--c2);transform:translateY(2px)}
.fg--w-tower .tw-actions{display:flex;gap:.8rem;flex-wrap:wrap;justify-content:center}
.fg--w-tower .tw-back{min-height:48px;padding:.3rem 1.2rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
`;

const CARDS = Array.from({ length: 11 }, (_, i) => i);

function Icon({ lit }: { lit: boolean }) {
  return <span className={`tw-icon ${lit ? "tw-icon-lit" : "tw-icon-off"}`} aria-hidden="true" />;
}

/** Fill the Frame: light or darken the tower's ten windows, then name the other part with number cards. */
export function TowerFrameGame({ scene, outcome, onAnswer }: SceneRendererProps<TowerData>) {
  useGameStyles("w-tower", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { mode, value, words, skin, ui } = scene;
  const startLit = mode === "off";
  const blanks = mode === "off" ? 2 : 1;
  const [windows, setWindows] = useState<boolean[]>(() => Array.from({ length: 10 }, () => startLit));
  const [naming, setNaming] = useState(false);
  const [chosen, setChosen] = useState<(number | undefined)[]>(() => Array.from({ length: blanks }, () => undefined));
  const lit = windows.filter(Boolean).length;
  // A round is never sent as it started: something must be lit, and a full tower must lose a window.
  const ready = startLit ? lit < 10 : lit > 0;
  const full = chosen.every((c) => c !== undefined);

  const toggle = (i: number): void => {
    setWindows(windows.map((w, j) => (j === i ? !w : w)));
    announce(`${words.window} ${i + 1}, ${windows[i] ? words.off : words.lit}`);
  };
  const choose = (card: number): void => {
    const empty = chosen.indexOf(undefined);
    const at = blanks === 1 ? 0 : empty;
    if (at < 0) return;
    setChosen(chosen.map((c, i) => (i === at ? card : c)));
    announce(String(card));
  };
  const blank = (i: number) => (
    <button
      type="button"
      className="tw-blank"
      disabled={locked}
      aria-label={`${words.blank} ${i + 1}: ${chosen[i] ?? "?"}`}
      onClick={() => setChosen(chosen.map((c, j) => (j === i ? undefined : c)))}
    >
      {chosen[i] ?? "?"}
    </button>
  );

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-tower">
      <p className="tw-sign" role="img" aria-label={`${words.sign} ${value}`}>
        {mode === "more" ? (
          <>
            <Icon lit />
            <span aria-hidden="true">5 + {value}</span>
          </>
        ) : (
          <>
            <Icon lit={mode !== "dark"} />
            <span aria-hidden="true">{value}</span>
          </>
        )}
      </p>
      <div className="tw-frame" role="group" aria-label={words.frame}>
        {windows.map((on, i) => (
          <button
            key={i}
            type="button"
            className={`tw-win${on ? " tw-on" : ""}`}
            disabled={locked || naming}
            aria-pressed={on}
            aria-label={`${words.window} ${i + 1}, ${on ? words.lit : words.off}`}
            onClick={() => toggle(i)}
          />
        ))}
      </div>
      {naming ? (
        <>
          {mode === "off" ? (
            <p className="tw-ask">
              <span>
                {value} {words.isFive}
              </span>
              {blank(0)}
              <span>{words.moreDark}</span>
              <Icon lit={false} />
              {blank(1)}
            </p>
          ) : (
            <p className="tw-ask">
              <Icon lit={mode !== "build"} />
              <span>{words.ask}</span>
            </p>
          )}
          <div className="tw-cards" role="group" aria-label={words.cards}>
            {CARDS.map((c) => (
              <button
                key={c}
                type="button"
                className="tw-card"
                disabled={locked}
                aria-pressed={blanks === 1 && chosen[0] === c}
                onClick={() => choose(c)}
              >
                {c}
              </button>
            ))}
          </div>
          <div className="tw-actions">
            <button
              type="button"
              className="tw-back"
              disabled={locked}
              onClick={() => {
                setNaming(false);
                setChosen(chosen.map(() => undefined));
              }}
            >
              {words.back}
            </button>
            <button type="button" className="fg-go" disabled={locked || !full} onClick={() => send([lit, ...chosen].join("-"))}>
              {ui["go"]}
            </button>
          </div>
        </>
      ) : (
        <div className="tw-actions">
          <button type="button" className="fg-go" disabled={locked || !ready} onClick={() => setNaming(true)}>
            {words.next}
          </button>
        </div>
      )}
      {region}
    </GameShell>
  );
}
