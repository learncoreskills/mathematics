import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { LonelySockGame as LonelySockData } from "./types.js";

const CSS = `
.fg--w-lonelysock .ls-count{margin:0;font-size:1.2rem;font-weight:900;text-align:center}
.fg--w-lonelysock .ls-washer{display:flex;flex-direction:column;align-items:center;padding:12px;border-radius:26px;border:4px solid var(--c1);background:#fff}
.fg--w-lonelysock .ls-drum{position:relative;width:200px;height:200px;box-sizing:border-box;border-radius:50%;border:8px solid var(--c1);background:color-mix(in srgb,var(--c2) 22%,white);overflow:hidden}
.fg--w-lonelysock .ls-sock{position:absolute;font-size:30px;line-height:34px;animation:ls-tumble .7s ease-in both}
.fg--w-lonelysock .ls-door{display:flex;align-items:center;justify-content:center;width:100%;height:100%;font-size:5rem;font-weight:900;color:var(--ink)}
.fg--w-lonelysock .ls-paired{display:flex;flex-wrap:wrap;justify-content:center;align-content:center;gap:4px;width:100%;height:100%;padding:0 14px;box-sizing:border-box}
.fg--w-lonelysock .ls-pair{display:flex;justify-content:center;width:70px;font-size:28px;line-height:34px;border-radius:999px;border:2px solid var(--ink);background:#fff;animation:ls-pop .5s ease-out both}
.fg--w-lonelysock .ls-lone{border-style:dashed;background:#ffe27a}
.fg--w-lonelysock .ls-gap{width:30px}
@keyframes ls-tumble{from{translate:0 -180px;rotate:-200deg}to{translate:0 0;rotate:0deg}}
@keyframes ls-pop{from{transform:scale(.3) rotate(-25deg);opacity:0}to{transform:none;opacity:1}}
@media (prefers-reduced-motion:reduce){.fg--w-lonelysock .ls-sock,.fg--w-lonelysock .ls-pair{animation:none}}
.fg--w-lonelysock .ls-row{display:flex;flex-wrap:wrap;justify-content:center;gap:10px;width:min(96vw,420px)}
.fg--w-lonelysock button.ls-pick{min-width:130px;min-height:56px;padding:.3rem .6rem;border:3px solid var(--c1);border-radius:14px;background:#fff;color:var(--ink);font-size:1.1rem;font-weight:800;cursor:pointer}
.fg--w-lonelysock button.ls-pick[aria-pressed="true"]{background:#ffe27a;border-color:var(--ink)}
.fg--w-lonelysock button.ls-pick:focus-visible{outline:4px solid var(--ink);outline-offset:2px}
.fg--w-lonelysock button.ls-pick:disabled{cursor:default}
`;

export function LonelySockGame({ scene, outcome, onAnswer }: SceneRendererProps<LonelySockData>) {
  useGameStyles("w-lonelysock", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { mode, loads, words, skin, ui } = scene;
  // One load at a time: the predictions already washed, and the one being chosen.
  const [done, setDone] = useState<string[]>([]);
  const [choice, setChoice] = useState("");
  const [washed, setWashed] = useState(false);

  const step = washed ? done.length - 1 : done.length;
  const { n, spots } = loads[step] ?? { n: 0, spots: [] };
  const truth = n % 2 === 0 ? "e" : "o";
  const resultName = truth === "e" ? words.pairs : words.alone;
  const verdict = `${done[step] === truth ? words.right : words.look} ${resultName}`;
  const last = done.length === loads.length;
  const count = `${words.load} ${String(step + 1)} ${words.of} ${String(loads.length)}`;

  const wash = () => {
    const all = [...done, choice];
    setDone(all);
    setWashed(true);
    announce(`${choice === truth ? words.right : words.look} ${resultName}`);
    if (all.length === loads.length) send(all.join(""));
  };
  const next = () => {
    setWashed(false);
    setChoice("");
    announce(`${words.load} ${String(done.length + 1)} ${words.of} ${String(loads.length)}`);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-lonelysock">
      <p className="ls-count">{count}</p>
      <div className="ls-washer" role="group" aria-label={words.washer}>
        {/* The key brings each new load tumbling in. */}
        <div key={step} className="ls-drum" role="img" aria-label={`${words.socks}: ${String(n)}${washed ? `. ${resultName}` : ""}`}>
          {washed ? (
            <span className="ls-paired">
              {Array.from({ length: Math.ceil(n / 2) }, (_, k) =>
                2 * k + 1 < n ? (
                  <span key={k} className="ls-pair">
                    <span>🧦</span>
                    <span>🧦</span>
                  </span>
                ) : (
                  <span key={k} className="ls-pair ls-lone">
                    <span>🧦</span>
                    <span className="ls-gap" />
                  </span>
                ),
              )}
            </span>
          ) : mode === "num" ? (
            <span className="ls-door">{n}</span>
          ) : (
            spots.map((spot, i) => (
              <span
                key={spot}
                className="ls-sock"
                style={{
                  left: 26 + (spot % 4) * 35 + ((spot * 7) % 7) - 3,
                  top: 36 + Math.floor(spot / 4) * 40 + ((spot * 11) % 13) - 6,
                  transform: `rotate(${String(((spot * 67) % 120) - 60)}deg)`,
                  animationDelay: `${String(i * 80)}ms`,
                }}
              >
                🧦
              </span>
            ))
          )}
        </div>
      </div>
      {washed ? <p className="ls-count">{verdict}</p> : null}
      <div className="ls-row">
        {(
          [
            ["e", "🧦🧦", words.pairs],
            ["o", "🧦❓", words.alone],
          ] as const
        ).map(([value, icon, label]) => (
          <button key={value} type="button" className="ls-pick" aria-label={label} aria-pressed={choice === value} disabled={locked || washed} onClick={() => setChoice(value)}>
            <span aria-hidden="true">{icon}</span>
            <br />
            {label}
          </button>
        ))}
      </div>
      {washed && !last ? (
        <button type="button" className="fg-go" aria-label={words.next} disabled={locked} onClick={next}>
          {words.next} ➜
        </button>
      ) : (
        <button type="button" className="fg-go" aria-label={words.wash} disabled={locked || washed || choice === ""} onClick={wash}>
          🫧 {words.wash}
        </button>
      )}
      {region}
    </GameShell>
  );
}
