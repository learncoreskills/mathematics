import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

import type { SceneOutcome } from "@learncoreskills/activity-ui";

import { HINT_STEPS, reasonForAnswer } from "../../../world-games/feedback.js";
import type { GameSkin } from "./types.js";

const STYLE_ID = "fractopia-game-styles";

/** Shared look of the Fractopia mini-games; injected once so the games work in any host. Each game adds its own block below. */
export const GAME_CSS = `
.fg{--c1:#e8553a;--c2:#ffe3d6;--ink:var(--color-ink,#3a2e57);position:relative;width:100%;max-width:640px;margin:0 auto;color:var(--ink);font-family:var(--font-body,inherit);display:flex;flex-direction:column;align-items:stretch;gap:.6rem}
.fg-deco{position:absolute;inset:0;z-index:0;pointer-events:none;overflow:hidden;border-radius:var(--radius-md,18px)}
.fg-deco span{position:absolute;font-size:2rem;opacity:.16;left:calc(var(--i)*19% - 2%);top:calc(6% + var(--i)*15%);animation:fg-drift 9s ease-in-out infinite alternate;animation-delay:calc(var(--i)*-1.7s)}
.fg-deco span:nth-child(2n){font-size:2.8rem;opacity:.1}
.fg-banner{display:flex;align-items:center;gap:.5rem;flex-wrap:wrap;justify-content:center}
.fg-chip{background:color-mix(in srgb,var(--c1) 16%,white);color:color-mix(in srgb,var(--c1) 70%,black);font-weight:800;font-size:.8rem;border-radius:999px;padding:.15rem .75rem;white-space:nowrap}
.fg .fg-title{font-family:var(--font-display,inherit);font-size:.9rem;font-weight:700;margin:0;color:var(--color-ink-soft,#6b5f8c)}
.fg-stage{position:relative;z-index:1;overflow:hidden;width:100%;display:flex;flex-direction:column;align-items:center;gap:.8rem;min-height:170px;padding:1rem .8rem 1.1rem;border-radius:var(--radius-md,18px);background:#fff;border:2px solid color-mix(in srgb,var(--c1) 30%,#ece7ff);box-shadow:0 4px 0 color-mix(in srgb,var(--c1) 18%,#ece7ff)}
.fg-stage>*:not(.fg-deco):not(.fg-hero){position:relative;z-index:1}
.fg-hero{position:absolute;right:.5rem;top:.3rem;font-size:2.1rem;line-height:1;animation:fg-bob 2.6s ease-in-out infinite;filter:drop-shadow(0 4px 0 rgba(0,0,0,.18));z-index:2;pointer-events:none}
.fg--correct .fg-hero{animation:fg-cheer .7s ease 2}
.fg--wrong .fg-hero{animation:fg-sad .6s ease}
.fg-go{min-height:52px;padding:.4rem 1.8rem;border:0;border-radius:999px;background:var(--color-purple,#7c4dff);color:#fff;font-family:var(--font-display,inherit);font-size:1.15rem;font-weight:800;cursor:pointer;box-shadow:0 5px 0 var(--color-purple-dark,#5e35d8);transition:transform .12s}
.fg-go:hover:not(:disabled){transform:translateY(-2px)}
.fg-go:active:not(:disabled){transform:translateY(3px);box-shadow:0 2px 0 var(--color-purple-dark,#5e35d8)}
.fg-go:disabled{opacity:.45;cursor:default}
.fg-go:focus-visible,.fg button:focus-visible{outline:4px solid var(--ink);outline-offset:2px}
.fg-frac{display:inline-flex;flex-direction:column;align-items:center;line-height:1.05;font-weight:800;vertical-align:middle}
.fg-frac b{display:block;padding:0 .2em}
.fg-frac i{display:block;width:100%;height:2px;background:currentColor;border-radius:1px;font-size:0}
.fg .fg-hint{margin:0;font-family:var(--font-body,inherit);font-size:1rem;font-weight:700;color:var(--color-ink-soft,#6b5f8c);text-align:center}
.fg-result{margin:0;padding:.35rem .9rem;border-radius:999px;align-self:center;font-weight:800;font-size:1.05rem;text-align:center}
.fg-result:empty{padding:0;height:0;margin-top:-.6rem}
.fg-result--correct{background:#e3f6e8;color:#14562a;border:2px solid #14562a}
.fg-result--wrong{background:#fdebe6;color:#8f2412;border:2px solid #8f2412}
.fg .fg-help{display:flex;align-items:flex-start;gap:.5rem;margin:0;padding:.5rem .9rem;border-radius:var(--radius-md,18px);background:#eef3ff;color:#1f3a73;border:2px solid #1f3a73;font-size:1rem;font-weight:700;line-height:1.35}
.fg .fg-help:empty{padding:0;border:0;height:0;margin-top:-.6rem;overflow:hidden}
.fg .fg-help--reason{background:#fff7e0;color:#5c4200;border-color:#5c4200}
@keyframes fg-drift{to{transform:translate(18px,14px) rotate(8deg)}}
@keyframes fg-bob{50%{transform:translateY(-6px) rotate(4deg)}}
@keyframes fg-cheer{30%{transform:translateY(-22px) scale(1.25) rotate(-8deg)}60%{transform:translateY(0) scale(1.1) rotate(8deg)}}
@keyframes fg-sad{30%{transform:rotate(-14deg) translateY(4px)}60%{transform:rotate(10deg)}}
@keyframes fg-pop{0%{transform:scale(.4);opacity:0}70%{transform:scale(1.15)}100%{transform:scale(1);opacity:1}}
@keyframes fg-shake{25%{transform:translateX(-7px)}75%{transform:translateX(7px)}}
@media (prefers-reduced-motion:reduce){.fg *{animation:none!important;transition:none!important}}
`;

const registered = new Set<string>();

/** Adds a game's own CSS once (the shared block goes in first). */
export function useGameStyles(id: string, css: string): void {
  useEffect(() => {
    for (const [key, text] of [[STYLE_ID, GAME_CSS], [`${STYLE_ID}-${id}`, css]] as const) {
      if (registered.has(key) && document.getElementById(key) !== null) continue;
      registered.add(key);
      const style = document.createElement("style");
      style.id = key;
      style.textContent = text;
      document.head.appendChild(style);
    }
  }, [id, css]);
}

/** A stacked fraction, `3` over `4`. */
export function Frac({ n, d }: { n: number | string; d: number | string }) {
  return (
    <span className="fg-frac" aria-label={`${n}/${d}`}>
      <b aria-hidden="true">{n}</b>
      <i aria-hidden="true" />
      <b aria-hidden="true">{d}</b>
    </span>
  );
}

/** Splits `n/d` text into a stacked fraction; other text is shown as it is. */
export function FracText({ text }: { text: string }) {
  const m = /^(\d+)\/(\d+)$/.exec(text);
  return m ? <Frac n={m[1]!} d={m[2]!} /> : <>{text}</>;
}

export interface GameShellProps {
  skin: GameSkin;
  title: string;
  outcome: SceneOutcome;
  game: string;
  /** The game's translated words; with `right` and `wrong` the shell also says the result in text (not by animation alone). */
  ui?: Record<string, string>;
  children: ReactNode;
}

// F-2026-12-17-0102: the hint ladder and wrong-answer reason need the answer given and the number of consecutive wrong
// outcomes. The games' `present()` cannot know them, and `useSubmit` locks after one send, so they live here, in a
// store that outlives a game component (a new question mounts a fresh one). One game is on screen at a time.
let lastAnswer = "";
let streak = { key: "", wrongs: 0 };

/** Forgets the last answer and the wrong streak (tests; a new session). */
export function resetHintStreak(): void {
  lastAnswer = "";
  streak = { key: "", wrongs: 0 };
}

/** The activity's identity: its skin is derived from world + activity id, so another activity has another key. */
function activityKey(game: string, skin: GameSkin): string {
  const world = (skin as GameSkin & { world?: string }).world ?? "";
  return [game, world, skin.land, skin.place, skin.c1, skin.c2, skin.hero, skin.treat].join("|");
}

/** Consecutive wrong outcomes of this activity, counted once per outcome change; a correct one or a new activity restarts it. */
function useWrongStreak(key: string, outcome: SceneOutcome): number {
  const [wrongs, setWrongs] = useState(0);
  const seen = useRef<SceneOutcome | null>(null);
  useEffect(() => {
    if (seen.current === outcome) return;
    seen.current = outcome;
    if (streak.key !== key) streak = { key, wrongs: 0 };
    if (outcome === "wrong") streak.wrongs += 1;
    else if (outcome === "correct") streak.wrongs = 0;
    setWrongs(streak.wrongs);
  }, [key, outcome]);
  return wrongs;
}

/** From this many consecutive wrong tries, a tagged reason is followed by the ladder rung too (F-2026-12-17-0202). */
const REASON_PLUS_HINT_FROM = 2;

/**
 * What the help line says now: the reason for the answer given if the game has one, else the ladder rung.
 * A child who keeps slipping (two or more consecutive wrong tries) gets the reason and the stronger rung together.
 */
function helpText(ui: Record<string, string>, outcome: SceneOutcome, wrongs: number): { text: string; kind: "reason" | "hint" } | undefined {
  if (outcome !== "wrong") return undefined;
  const reason = reasonForAnswer(ui, lastAnswer);
  const hint = ui[`hint.${Math.min(wrongs, HINT_STEPS)}`];
  if (reason !== undefined) {
    return wrongs >= REASON_PLUS_HINT_FROM && hint !== undefined ? { text: `${reason} ${hint}`, kind: "hint" } : { text: reason, kind: "reason" };
  }
  return hint === undefined ? undefined : { text: hint, kind: "hint" };
}

/** The themed stage every game sits in: the country's colours, drifting scenery, a banner and the mascot who reacts. */
export function GameShell({ skin, title, outcome, game, ui, children }: GameShellProps) {
  const right = ui?.["right"];
  const wrong = ui?.["wrong"];
  const key = activityKey(game, skin);
  const wrongs = useWrongStreak(key, outcome);
  const hasHelp = ui !== undefined && (ui["reasonFor"] !== undefined || ui["hint.1"] !== undefined || ui["hint.2"] !== undefined || ui["hint.3"] !== undefined);
  const help = ui !== undefined && hasHelp ? helpText(ui, outcome, wrongs) : undefined;
  const style = { "--c1": skin.c1, "--c2": skin.c2 } as CSSProperties;
  return (
    <div className={`fg fg--${game}${outcome === "correct" ? " fg--correct" : outcome === "wrong" ? " fg--wrong" : ""}`} style={style} data-land={skin.land}>
      <div className="fg-banner">
        <span className="fg-chip">{skin.place}</span>
        <p className="fg-title">{title}</p>
      </div>
      <div className="fg-stage">
        <div className="fg-deco" aria-hidden="true">
          {skin.deco.map((d, i) => (
            <span key={i} style={{ "--i": i } as CSSProperties}>
              {d}
            </span>
          ))}
        </div>
        <span className="fg-hero" aria-hidden="true">
          {skin.hero}
        </span>
        {children}
      </div>
      {right !== undefined && wrong !== undefined && (
        <p className={`fg-result${outcome === "correct" ? " fg-result--correct" : outcome === "wrong" ? " fg-result--wrong" : ""}`} aria-live="polite">
          {outcome === "correct" && (
            <>
              <span aria-hidden="true">✔</span> {right}
            </>
          )}
          {outcome === "wrong" && (
            <>
              <span aria-hidden="true">✖</span> {wrong}
            </>
          )}
        </p>
      )}
      {hasHelp && (
        <p className={`fg-help${help === undefined ? "" : ` fg-help--${help.kind}`}`} role="status" aria-live="polite" aria-label={ui?.["help"] ?? title}>
          {help !== undefined && (
            <>
              <span aria-hidden="true">{help.kind === "reason" ? "💡" : "🧭"}</span>
              <span>{help.text}</span>
            </>
          )}
        </p>
      )}
    </div>
  );
}

/** One submit: true once the child has answered or the question is over. */
export function useSubmit(outcome: SceneOutcome, onAnswer: ((answer: string) => void) | undefined): { locked: boolean; send: (answer: string) => void } {
  const [sent, setSent] = useState(false);
  return {
    locked: sent || outcome !== "pending",
    send: (answer) => {
      if (sent || outcome !== "pending") return;
      setSent(true);
      lastAnswer = answer;
      onAnswer?.(answer);
    },
  };
}
