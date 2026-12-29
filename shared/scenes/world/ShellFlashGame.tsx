import { useEffect, useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { ShellFlashGame as ShellData } from "./types.js";

const CSS = `
.fg--w-shell .sf-beach{display:flex;justify-content:center;gap:.8rem;width:min(94vw,420px);box-sizing:border-box;padding:.7rem;border-radius:22px;border:4px solid var(--c1);background:linear-gradient(#8fd3f4,#f7dfa5 70%)}
.fg--w-shell .sf-place{flex:1;display:flex;flex-direction:column;align-items:center;gap:.3rem;min-width:0}
.fg--w-shell .sf-name{margin:0;font-weight:800;color:var(--ink);text-align:center}
.fg--w-shell .sf-pool{display:flex;align-items:center;justify-content:center;width:100%;max-width:170px;height:140px;border-radius:40%;border:5px solid #8a7560;background:#dff4fb}
.fg--w-shell .sf-grid{display:grid;grid-template-columns:repeat(3,38px);grid-template-rows:repeat(3,38px);animation:fg-pop .15s ease}
.fg--w-shell .sf-grid span{display:flex;align-items:center;justify-content:center;font-size:1.8rem}
.fg--w-shell .sf-covered{font-size:3.5rem}
.fg--w-shell .sf-lid{display:flex;align-items:center;justify-content:center;width:84px;height:84px;border-radius:50%;border:5px solid #6b4423;background:#c89058;color:#1d1208;font-size:2.8rem;font-weight:800}
.fg--w-shell .sf-frame{display:grid;grid-template-columns:repeat(5,minmax(48px,60px));justify-content:center;gap:5px;padding:7px;border-radius:14px;background:#8a5a2b}
.fg--w-shell .sf-space{display:flex;align-items:center;justify-content:center;min-height:56px;padding:0;border:0;border-radius:10px;background:#fff6df;cursor:pointer}
.fg--w-shell .sf-counter{display:block;width:34px;height:34px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ffc2a8,#c2482a);animation:fg-pop .15s ease}
.fg--w-shell .sf-look{display:flex;align-items:center;gap:.5rem;min-height:56px;padding:.3rem 1.4rem;border:3px solid var(--c1);border-radius:999px;background:var(--c2);color:var(--ink);font-size:1.1rem;font-weight:800;cursor:pointer}
.fg--w-shell .sf-sum{margin:0;font-size:1.6rem;font-weight:800;color:var(--ink);text-align:center}
.fg--w-shell .sf-space:disabled,.fg--w-shell .sf-look:disabled{opacity:.55;cursor:default}
`;

const SPACES = Array.from({ length: 10 }, (_, i) => i);
const CELLS = Array.from({ length: 9 }, (_, i) => i);
/** The pause between the first group hiding and the next one washing in. */
const GAP = 700;

/** Flash and Fill: watch two groups of shells, then fill the ten-frame with one counter for every shell. */
export function ShellFlashGame({ scene, outcome, onAnswer }: SceneRendererProps<ShellData>) {
  useGameStyles("w-shell", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { story, groups, ms, words, skin, ui } = scene;
  const [looks, setLooks] = useState(0);
  /** Which step of the story is playing; undefined when everything is covered. */
  const [step, setStep] = useState<number>();
  const [filled, setFilled] = useState<number[]>([]);

  // "add": one group, a pause, then the next. "put": both at once.
  const steps: { show: number[]; ms: number }[] =
    story === "put"
      ? [{ show: [0, 1], ms: ms + GAP }]
      : [...(groups[0]!.lid ? [] : [{ show: [0], ms }]), { show: [], ms: GAP }, { show: [1], ms }];
  const playing = step !== undefined;
  const wait = step === undefined ? 0 : steps[step]!.ms;
  const last = steps.length - 1;

  useEffect(() => {
    if (step === undefined) return undefined;
    const timer = window.setTimeout(() => setStep(step < last ? step + 1 : undefined), wait);
    return () => window.clearTimeout(timer);
  }, [step, wait, last]);

  const nameOf = (i: number): string => (i === 0 ? words.first : words.second);
  const amount = (n: number): string => `${String(n)} ${n === 1 ? words.shell : words.shells}`;

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-shell">
      <div className="sf-beach">
        {groups.map((group, i) => {
          // Once solved, the shells come back so the child can see the two groups make the total.
          const open = !group.lid && (outcome === "correct" || (step !== undefined && steps[step]!.show.includes(i)));
          return (
            <div key={i} className="sf-place">
              <p className="sf-name">{nameOf(i)}</p>
              <div
                className="sf-pool"
                role="img"
                aria-label={`${nameOf(i)}: ${group.lid || open ? amount(group.n) : words.hidden}`}
              >
                {group.lid ? (
                  <span className="sf-lid" aria-hidden="true">
                    {group.n}
                  </span>
                ) : open ? (
                  <span className="sf-grid" aria-hidden="true">
                    {CELLS.map((cell) => (
                      <span key={cell}>{group.cells.includes(cell) ? "🐚" : null}</span>
                    ))}
                  </span>
                ) : (
                  <span className="sf-covered" aria-hidden="true">
                    🌊
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
      <button
        type="button"
        className="sf-look"
        aria-label={looks === 0 ? words.look : words.again}
        disabled={locked || playing}
        onClick={() => {
          setStep(0);
          setLooks(looks + 1);
          announce(words.look);
        }}
      >
        <span aria-hidden="true">👁️</span>
        {looks === 0 ? words.look : words.again}
      </button>
      <div className="sf-frame" role="group" aria-label={words.frame}>
        {SPACES.map((space) => {
          const on = filled.includes(space);
          return (
            <button
              key={space}
              type="button"
              className="sf-space"
              aria-label={`${words.space} ${String(space + 1)}`}
              aria-pressed={on}
              disabled={locked || looks === 0}
              onClick={() => setFilled(on ? filled.filter((s) => s !== space) : [...filled, space])}
            >
              {on ? <span className="sf-counter" aria-hidden="true" /> : null}
            </button>
          );
        })}
      </div>
      {outcome === "correct" ? (
        <p className="sf-sum">
          {`${String(groups[0]!.n)} ${words.and} ${String(groups[1]!.n)} ${words.make} ${String(groups[0]!.n + groups[1]!.n)}`}
        </p>
      ) : null}
      <button
        type="button"
        className="fg-go"
        aria-label={words.done}
        disabled={locked || looks === 0 || filled.length === 0}
        onClick={() => {
          setStep(undefined);
          send(String(filled.length));
        }}
      >
        ✓ {words.done}
      </button>
      {region}
    </GameShell>
  );
}
