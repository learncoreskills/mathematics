import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { ANSWER, START, brokeSlip, posePoints, press, samePose, type Pose } from "../../world-games/shapeposter.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { ShapePosterGame as PosterData } from "./types.js";

const CSS = `
.fg--w-shapeposter .sp-how{margin:0;font-weight:800;color:var(--ink);text-align:center}
.fg--w-shapeposter .sp-box{display:flex;flex-wrap:wrap;justify-content:center;gap:.6rem;padding:.8rem;width:min(94vw,440px);border-radius:18px;background:#f6e2b3;border:5px solid var(--c2)}
.fg--w-shapeposter .sp-toy{width:104px;height:104px;padding:4px;border:3px solid var(--c1);border-radius:18px;background:#fff;cursor:pointer}
.fg--w-shapeposter svg{display:block;width:100%;height:100%}
.fg--w-shapeposter .sp-stage{width:190px;height:190px;border-radius:24px;background:#fff;border:4px dashed var(--c1)}
.fg--w-shapeposter .sp-knobs{display:flex;flex-wrap:wrap;justify-content:center;gap:.5rem}
.fg--w-shapeposter .sp-knob{min-width:88px;min-height:56px;padding:.3rem .8rem;border:3px solid var(--c1);border-radius:16px;background:var(--c2);color:var(--ink);font-weight:900;font-size:1rem;cursor:pointer}
.fg--w-shapeposter .sp-note{margin:0;min-height:1.4em;font-weight:800;color:var(--ink);text-align:center}
.fg--w-shapeposter .sp-poster{display:flex;flex-wrap:wrap;justify-content:center;gap:.4rem;width:min(94vw,440px);padding:.6rem;border-radius:18px;background:#f6e2b3}
.fg--w-shapeposter .sp-frame{position:relative;width:76px;height:76px;border:4px solid var(--c2);border-radius:8px;background:#fff}
.fg--w-shapeposter .sp-mark{position:absolute;right:-6px;bottom:-8px;font-size:1.4rem}
`;

const COLOURS = ["#c2303a", "#1f62b0", "#a35b00", "#1f7a45", "#6f36a8"];
const ICONS = { turn: "🔄", long: "↔️", big: "🔍", trap: "✋" } as const;

function Drawing({ d, angle = 0, colour }: { d: string; angle?: number; colour: number }) {
  return (
    <svg viewBox="-50 -50 100 100" aria-hidden="true">
      <path d={d} transform={`rotate(${angle})`} fill="none" stroke={COLOURS[colour]} strokeWidth={5} strokeLinejoin="miter" />
    </svg>
  );
}

const path = (points: [number, number][]): string => `M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(" L")} Z`;

/**
 * Shape Poster: take the named shape from the box, pose it, and stamp pictures that all look different. A wrong toy, or
 * a stamp of a spoiled shape, ends the turn; a repeated picture only asks for another pose.
 */
export function ShapePosterGame({ scene, outcome, onAnswer }: SceneRendererProps<PosterData>) {
  useGameStyles("w-shapeposter", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { shape, toys, frames, knobs, wonks, words, skin, ui } = scene;
  const [colour, setColour] = useState<number | null>(null);
  const [pose, setPose] = useState<Pose>(START);
  const [stamps, setStamps] = useState<Pose[]>([]);
  const [note, setNote] = useState("");

  const say = (text: string): void => {
    setNote(text);
    announce(text);
  };

  const take = (kind: PosterData["toys"][number]["kind"], toyColour: number): void => {
    if (locked) return;
    if (kind !== shape) return send(`let_${kind}`);
    setColour(toyColour);
    setPose({ ...START, trap: wonks[0] ?? 0 });
  };

  const stamp = (): void => {
    if (locked) return;
    if (pose.trap !== 0) return send(brokeSlip(shape, pose.trap));
    if (stamps.some((s) => samePose(shape, s, pose))) return say(words.same);
    const next = [...stamps, pose];
    setStamps(next);
    say(words.still);
    if (next.length === frames) return send(ANSWER);
    const wonk = wonks[next.length];
    if (wonk !== undefined) setPose({ ...pose, trap: wonk });
  };

  const look = pose.trap === 0 ? shape : shape === "rect" ? "slant" : pose.trap < 0 ? "pentagon" : "seven";

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-shapeposter">
      <p className="sp-how">{colour === null ? words.howBox : words.how}</p>
      {colour === null ? (
        <div className="sp-box" role="group" aria-label={words.box}>
          {toys.map((toy, i) => (
            <button key={toy.id} type="button" className="sp-toy" disabled={locked} aria-label={`${words.toy} ${i + 1}: ${words[`d.${toy.kind}`]}`} onClick={() => take(toy.kind, toy.colour)}>
              <Drawing d={toy.d} angle={toy.angle} colour={toy.colour} />
            </button>
          ))}
        </div>
      ) : (
        <>
          <div className="sp-stage" role="img" aria-label={`${words.yours}: ${words[`d.${look}`]}`}>
            <Drawing d={path(posePoints(shape, pose))} colour={colour} />
          </div>
          <div className="sp-knobs">
            {knobs.map((knob) => (
              <button key={knob} type="button" className="sp-knob" disabled={locked} aria-label={words[`knob.${knob}`]} onClick={() => setPose((p) => press(p, knob))}>
                <span aria-hidden="true">{ICONS[knob]}</span> {words[`knob.${knob}`]}
              </button>
            ))}
          </div>
          <button type="button" className="fg-go" disabled={locked} aria-label={words.stamp} onClick={stamp}>
            {words.stamp}
          </button>
          <p className="sp-note">{note}</p>
        </>
      )}
      <div className="sp-poster" role="group" aria-label={words.poster}>
        {Array.from({ length: frames }, (_, i) => {
          const done = stamps[i];
          return (
            <span key={i} className="sp-frame" role="img" aria-label={`${words.frame} ${i + 1}: ${done === undefined ? words.empty : words.stamped}`}>
              {done !== undefined && (
                <>
                  <Drawing d={path(posePoints(shape, done))} colour={colour ?? 0} />
                  <span className="sp-mark" aria-hidden="true">⭐</span>
                </>
              )}
            </span>
          );
        })}
      </div>
      {region}
    </GameShell>
  );
}
