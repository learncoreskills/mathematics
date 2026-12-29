import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { RocketGame as RocketData } from "./types.js";

const CSS = `
.fg--w-rocket .rk-flag{margin:0;font-size:1.7rem;font-weight:800;color:var(--ink)}
.fg--w-rocket .rk-sky{display:flex;align-items:center;justify-content:center;gap:1rem;width:min(94vw,420px);padding:1rem;border-radius:24px;background:#16213f;border:4px solid var(--c1)}
.fg--w-rocket .rk-ship{font-size:3.4rem;line-height:1;transform:rotate(-45deg)}
.fg--w-rocket .rk-screen{display:grid;place-items:center;width:150px;height:110px;border-radius:16px;border:4px solid #8fa3d9;background:#eaffef;color:#10331b;font-size:3.6rem;font-weight:800}
.fg--w-rocket .rk-off{background:#0a0f1f;color:#8fa3d9;font-size:2.6rem}
.fg--w-rocket .rk-lamp{width:26px;height:26px;border-radius:50%;background:#39456b}
.fg--w-rocket .rk-blink{animation:rk-blink .5s ease}
@keyframes rk-blink{0%{background:#ffd23f;transform:scale(1.5)}100%{background:#39456b;transform:scale(1)}}
.fg--w-rocket .rk-row{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:.9rem}
.fg--w-rocket .rk-next{min-width:150px;min-height:72px;border-radius:999px;border:4px solid var(--c1);background:#fff;color:var(--ink);font-size:1.3rem;font-weight:800;cursor:pointer;box-shadow:0 5px 0 rgba(0,0,0,.22)}
.fg--w-rocket .rk-next:active:not(:disabled){transform:translateY(3px);box-shadow:0 2px 0 rgba(0,0,0,.22)}
.fg--w-rocket .rk-again{min-height:48px;padding:.3rem 1.2rem;border-radius:999px;border:3px solid var(--c1);background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
.fg--w-rocket .rk-next:disabled,.fg--w-rocket .rk-again:disabled{opacity:.45;cursor:default}
.fg--w-rocket .rk-ask{margin:0;font-size:1.25rem;font-weight:800;color:var(--ink);text-align:center}
.fg--w-rocket .rk-pad{display:flex;flex-wrap:wrap;justify-content:center;gap:.5rem;width:min(94vw,420px)}
.fg--w-rocket .rk-num{min-width:52px;min-height:52px;border-radius:14px;border:4px solid var(--c1);background:#fff;color:var(--ink);font-size:1.4rem;font-weight:800;cursor:pointer}
@media (prefers-reduced-motion:reduce){.fg--w-rocket .rk-blink{animation:none}}
`;

/** Rocket Countdown: count down into the dark, say which number the rocket is on, and launch exactly at zero. */
export function RocketGame({ scene, outcome, onAnswer }: SceneRendererProps<RocketData>) {
  useGameStyles("w-rocket", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { start, lit, checkAt, top, maxTaps, words, skin, ui } = scene;
  const [taps, setTaps] = useState(0);
  const [said, setSaid] = useState<number | null>(null);
  const asking = taps === checkAt && said === null;
  const dark = taps > lit;
  const shown = String(start - taps);

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-rocket">
      <p className="rk-flag" aria-hidden="true">
        0 ➜ 🔥🚀
      </p>
      <div className="rk-sky">
        <span className="rk-ship" aria-hidden="true">
          🚀
        </span>
        <div className={`rk-screen${dark ? " rk-off" : ""}`} role="img" aria-label={dark ? words.dark : `${words.screen} ${shown}`}>
          {dark ? "🌙" : shown}
        </div>
        {/* A new key on every tap restarts the blink: the child sees that the tap counted, but never how many. */}
        <span key={taps} className={`rk-lamp${taps > 0 ? " rk-blink" : ""}`} aria-hidden="true" />
      </div>
      <div className="rk-row">
        <button
          type="button"
          className="rk-next"
          aria-label={words.next}
          disabled={locked || asking || taps >= maxTaps}
          onClick={() => {
            const now = taps + 1;
            setTaps(now);
            const seen = now > lit ? `${words.beep} ${words.dark}` : `${words.screen} ${String(start - now)}`;
            announce(now === checkAt && said === null ? `${words.beep} ${words.ask}` : seen);
          }}
        >
          {words.next} ⏭️
        </button>
        <button
          type="button"
          className="fg-go"
          disabled={locked || said === null}
          // A wrong number is judged by itself; a right one is judged with the moment of the launch.
          onClick={() => send(`${String(said)}>${said === start - checkAt ? String(taps) : "stop"}`)}
        >
          {words.launch}
        </button>
      </div>
      {asking && (
        <>
          <p className="rk-ask">{words.ask}</p>
          <div className="rk-pad" role="group" aria-label={words.numbers}>
            {Array.from({ length: top + 1 }, (_, n) => (
              <button
                key={n}
                type="button"
                className="rk-num"
                aria-label={`${words.number} ${String(n)}`}
                disabled={locked}
                onClick={() => {
                  setSaid(n);
                  announce(words.dark);
                }}
              >
                {n}
              </button>
            ))}
          </div>
        </>
      )}
      <button
        type="button"
        className="rk-again"
        disabled={locked || taps === 0}
        onClick={() => {
          setTaps(0);
          setSaid(null);
          announce(`${words.screen} ${String(start)}`);
        }}
      >
        ↩️ {words.again}
      </button>
      {region}
    </GameShell>
  );
}
