import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { DuneRaceGame as DuneRaceData } from "./types.js";

const CSS = `
.fg--w-dunerace .dr-how{margin:0;color:var(--ink);font-weight:800;text-align:center}
.fg--w-dunerace .dr-row{display:flex;flex-wrap:wrap;justify-content:center;align-items:stretch;gap:.6rem;width:min(96vw,540px)}
.fg--w-dunerace .dr-card{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.2rem;flex:1 1 7rem;max-width:11rem;min-height:6rem;padding:.4rem;border:3px solid var(--c1);border-radius:16px;background:#fff;color:var(--ink);font-weight:800;line-height:1.2;text-align:center}
.fg--w-dunerace button.dr-card{cursor:pointer}
.fg--w-dunerace button.dr-card:disabled{cursor:default}
.fg--w-dunerace .dr-card[aria-pressed="true"]{background:color-mix(in srgb,var(--c2) 45%,white);outline:4px solid var(--c2)}
.fg--w-dunerace .dr-sand{border-color:#9a6a2c;background:#fdf3dc}
.fg--w-dunerace .dr-pic{font-size:2.4rem;line-height:1.15}
.fg--w-dunerace .dr-lane{display:block;width:100%;height:.8rem;border:2px solid #9a6a2c;border-radius:8px;background:#fdf3dc;overflow:hidden}
.fg--w-dunerace .dr-fill{display:block;height:100%;background:var(--c2);animation:dr-grow linear both}
@keyframes dr-grow{from{width:0}}
.fg--w-dunerace .dr-result{font-size:1.1rem}
@media (prefers-reduced-motion:reduce){.fg--w-dunerace .dr-fill{animation:none}}
`;

/** Seconds the sand takes to run out in the replay after an answer. */
const SAND_SECONDS = 2;

type Thing = DuneRaceData["timers"][number];

export function DuneRaceGame({ scene, outcome, onAnswer }: SceneRendererProps<DuneRaceData>) {
  useGameStyles("w-dunerace", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { mode, timers, racers, words, skin, ui } = scene;
  const [chosen, setChosen] = useState<string | null>(null);
  const [flags, setFlags] = useState<string[]>([]);
  const answered = outcome !== "pending";

  // The replay uses the sand the child chose (timer mode) or the only sand there is.
  const sand = mode === "timer" ? timers.find((t) => t.id === chosen) : timers[0];

  const picture = (t: Thing, friend?: string) => (
    <>
      <span className="dr-pic" aria-hidden="true">
        {friend ? `${friend} ${t.pic}` : t.pic}
      </span>
      <span>{t.name}</span>
    </>
  );

  /** After the answer: the friend's bar fills while the sand runs, and ends full (done) or part way (still busy). */
  const replay = (t: Thing) => {
    if (!answered || !sand) return null;
    const done = t.size < sand.size;
    return (
      <>
        <span className="dr-lane" aria-hidden="true">
          <span className="dr-fill" style={{ width: done ? "100%" : "45%", animationDuration: `${String(done ? SAND_SECONDS / 2 : SAND_SECONDS)}s` }} />
        </span>
        <span className="dr-result">
          <span aria-hidden="true">{done ? "✅ " : "⏳ "}</span>
          {done ? words.done : words.busy}
        </span>
      </>
    );
  };

  const toggle = (t: Thing): void => {
    const on = !flags.includes(t.id);
    setFlags(on ? [...flags, t.id] : flags.filter((id) => id !== t.id));
    announce(`${words.flag}: ${t.name} ${on ? "✓" : "✗"}`);
  };

  const submit = (): void => {
    if (mode === "flags") send(racers.filter((r) => flags.includes(r.id)).map((r) => r.id).join("+") || "none");
    else if (chosen !== null) send(chosen);
  };

  const choose = (t: Thing): void => {
    setChosen(t.id);
    announce(t.name);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-dunerace">
      {mode !== "timer" &&
        timers.map((t) => (
          <div key={t.id} className="dr-card dr-sand" role="group" aria-label={`${words.sand}: ${t.name}`}>
            <span>⏳ {words.lasts}</span>
            {picture(t)}
          </div>
        ))}
      <div className="dr-row">
        {racers.map((r) =>
          mode === "timer" ? (
            <div key={r.id} className="dr-card" role="group" aria-label={r.name}>
              {picture(r, r.friend)}
              {replay(r)}
            </div>
          ) : (
            <button
              key={r.id}
              type="button"
              className="dr-card"
              aria-label={r.name}
              aria-pressed={mode === "flags" ? flags.includes(r.id) : chosen === r.id}
              disabled={locked}
              onClick={() => (mode === "flags" ? toggle(r) : choose(r))}
            >
              {mode === "flags" && <span aria-hidden="true">{flags.includes(r.id) ? "🚩" : "⚪"}</span>}
              {picture(r, r.friend)}
              {replay(r)}
            </button>
          ),
        )}
      </div>
      <p className="dr-how">{mode === "racer" ? words.howRacer : mode === "flags" ? words.howFlags : words.howTimer}</p>
      {mode === "timer" && (
        <div className="dr-row">
          {timers.map((t) => (
            <button key={t.id} type="button" className="dr-card dr-sand" aria-label={`${words.sand}: ${t.name}`} aria-pressed={chosen === t.id} disabled={locked} onClick={() => choose(t)}>
              <span>⏳ {words.lasts}</span>
              {picture(t)}
            </button>
          ))}
        </div>
      )}
      <button type="button" className="fg-go" disabled={locked || (mode !== "flags" && chosen === null)} onClick={submit}>
        {words.flip}
      </button>
      {region}
    </GameShell>
  );
}
