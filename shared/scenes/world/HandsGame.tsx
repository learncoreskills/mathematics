import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { HandsGame as HandsData } from "./types.js";

const CSS = `
.fg--w-hands .fh-line{margin:0;max-width:30rem;font-weight:800;font-size:1.25rem;color:var(--ink);text-align:center}
.fg--w-hands .fh-how{margin:0;font-weight:700;color:var(--ink);text-align:center}
.fg--w-hands .fh-story{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:10px;min-height:56px;font-size:2.2rem}
.fg--w-hands .fh-card{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:6px;padding:.3rem .8rem;border:3px dashed var(--c1);border-radius:18px;background:#fff;color:#1d1208;font-weight:800}
.fg--w-hands .fh-hands{display:flex;flex-wrap:wrap;justify-content:center;gap:14px 24px}
.fg--w-hands .fh-hand{display:flex;flex-direction:column;align-items:center}
.fg--w-hands .fh-fingers{display:flex;align-items:flex-end;gap:2px;height:112px}
.fg--w-hands .fh-finger{width:48px;height:48px;padding:0;border:3px solid #8a4b24;border-bottom:0;border-radius:24px 24px 6px 6px;background:#d99a6c;cursor:pointer}
.fg--w-hands .fh-finger[aria-pressed="true"]{height:var(--long);background:#f6c49a}
.fg--w-hands .fh-finger[aria-pressed="true"]::before{content:"";display:block;width:22px;height:18px;margin:5px auto auto;border-radius:11px 11px 6px 6px;background:#fbe3d0}
.fg--w-hands .fh-finger:focus-visible{outline:4px solid var(--c2);outline-offset:2px}
.fg--w-hands .fh-palm{width:248px;height:54px;border:3px solid #8a4b24;border-radius:10px 10px 90px 90px;background:#f6c49a}
.fg--w-hands .fh-numbers{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;max-width:360px}
.fg--w-hands .fh-num{width:52px;height:52px;border:3px solid var(--c1);border-radius:14px;background:#fff;color:#1d1208;font-size:1.6rem;font-weight:800;cursor:pointer}
.fg--w-hands button:disabled{cursor:default}
`;

// Finger lengths, little finger to thumb on the left hand; the right hand mirrors them.
const LONG = [80, 100, 112, 96, 68];

/** Finger Hands: act out each part of the story by putting fingers up or down, then tap how many there are. */
export function HandsGame({ scene, outcome, onAnswer }: SceneRendererProps<HandsData>) {
  useGameStyles("w-hands", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { beats, pictures, icon, words, skin, ui } = scene;
  const [up, setUp] = useState<boolean[]>(() => Array.from({ length: 10 }, () => false));
  // The hands as they were when each earlier part was left.
  const [done, setDone] = useState<boolean[][]>([]);
  const step = done.length;
  const beat = beats[step] ?? beats[0]!;
  const last = step === beats.length - 1;
  const count = (hands: boolean[]): number => hands.filter(Boolean).length;
  const line = words[beat.kind].replace("#", String(beat.n));

  const tap = (i: number): void => {
    setUp(up.map((v, j) => (j === i ? !v : v)));
    announce(`${words.finger} ${String(i + 1)}: ${up[i] ? words.down : words.up}`);
  };
  const next = (): void => {
    const following = beats[step + 1];
    if (following === undefined) return;
    setDone([...done, up]);
    announce(words[following.kind].replace("#", String(following.n)));
  };
  const back = (): void => {
    const before = done[done.length - 1];
    if (before === undefined) return;
    setUp(before);
    setDone(done.slice(0, -1));
  };
  const answer = (n: number): void => send(`${[...done, up].map(count).join("-")}n${String(n)}`);

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-hands">
      <p className="fh-line">{line}</p>
      <div className="fh-story">
        {pictures && beat.kind !== "start" ? (
          <span className="fh-card" role="img" aria-label={words.rock}>
            🪨
          </span>
        ) : null}
        {pictures ? (
          <span className="fh-card" role="img" aria-label={`${String(beat.n)} ${words.things}`}>
            {beat.kind === "come" ? <span aria-hidden="true">➡️</span> : null}
            {Array.from({ length: beat.n }, (_, i) => (
              <span key={i} aria-hidden="true">
                {icon}
              </span>
            ))}
            {beat.kind === "go" ? <span aria-hidden="true">➡️</span> : null}
          </span>
        ) : (
          <span className="fh-card">
            {beat.n} <span aria-hidden="true">{icon}</span>
          </span>
        )}
      </div>
      <p className="fh-how">{words.how}</p>
      <div className="fh-hands" role="group" aria-label={words.hands}>
        {[0, 1].map((hand) => (
          <div key={hand} className="fh-hand">
            <div className="fh-fingers">
              {LONG.map((_, k) => {
                const i = hand * 5 + k;
                return (
                  <button
                    key={i}
                    type="button"
                    className="fh-finger"
                    style={{ ["--long" as string]: `${String(LONG[hand === 0 ? k : 4 - k])}px` }}
                    aria-pressed={up[i] === true}
                    aria-label={`${words.finger} ${String(i + 1)}: ${up[i] ? words.up : words.down}`}
                    disabled={locked}
                    onClick={() => tap(i)}
                  />
                );
              })}
            </div>
            <div className="fh-palm" aria-hidden="true" />
          </div>
        ))}
      </div>
      {last ? (
        <>
          <p className="fh-line">{words.ask}</p>
          <div className="fh-numbers" role="group" aria-label={words.ask}>
            {Array.from({ length: 11 }, (_, n) => (
              <button key={n} type="button" className="fh-num" aria-label={`${words.answer} ${String(n)}`} disabled={locked} onClick={() => answer(n)}>
                {n}
              </button>
            ))}
          </div>
        </>
      ) : (
        <button type="button" className="fg-go" disabled={locked} onClick={next}>
          {words.next}
        </button>
      )}
      {step > 0 ? (
        <button type="button" className="fg-go" disabled={locked} onClick={back}>
          {ui["undo"]}
        </button>
      ) : null}
      {outcome === "correct" ? <p className="fh-line">{`${scene.sum} = ${String(count(up))}`}</p> : null}
      {region}
    </GameShell>
  );
}
