import { useEffect, useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { StageGame as StageData, StagePiece } from "./types.js";

const CSS = `
.fg--w-stage .st-photo{padding:.4rem;background:#fff;border:3px solid var(--ink);border-radius:10px;box-shadow:0 4px 8px rgba(0,0,0,.25);transform:rotate(-2deg)}
.fg--w-stage .st-small{width:143px;height:127px;overflow:hidden}
.fg--w-stage .st-small>ol{transform:scale(.55);transform-origin:top left}
.fg--w-stage .st-set{position:relative;width:260px;height:230px;margin:0;padding:0;list-style:none;border-radius:14px;background:linear-gradient(color-mix(in srgb,var(--c2) 30%,white) 45%,#d9b98a 45%)}
.fg--w-stage .st-item{position:absolute;display:flex;justify-content:center;align-items:flex-start;border-radius:18px;border:3px solid var(--ink);background:#fff;line-height:1.1;box-shadow:0 8px 8px rgba(0,0,0,.3);transition:all .25s ease}
.fg--w-stage .st-scenery{background:#cdeac6}
.fg--w-stage .st-theatre{padding:.5rem;border-radius:20px;border:6px solid var(--c1);background:#fff;text-align:center}
.fg--w-stage .st-end{display:block;font-weight:800;font-size:.9rem;color:var(--ink)}
.fg--w-stage .st-toys{display:flex;flex-wrap:wrap;gap:.8rem;justify-content:center}
.fg--w-stage .st-toy{display:flex;flex-direction:column;align-items:center;gap:.35rem;padding:.4rem;border-radius:16px;border:3px dashed var(--c1);background:#fff;color:var(--ink);font-weight:800}
.fg--w-stage .st-face{font-size:2rem;line-height:1}
.fg--w-stage .st-move,.fg--w-stage .st-hear{min-height:48px;min-width:110px;padding:.3rem 1rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
.fg--w-stage .st-move:disabled{opacity:.4;cursor:default}
.fg--w-stage .st-clues{list-style:none;margin:0;padding:0;display:grid;gap:.35rem;width:min(94vw,460px)}
.fg--w-stage .st-clues li{padding:.4rem .8rem;border-radius:14px;background:#fff;border:3px solid var(--c1);color:var(--ink);font-weight:800;font-size:1.05rem;text-align:center}
`;

function speak(text: string, lang: string): void {
  if (typeof window.speechSynthesis === "undefined" || typeof window.SpeechSynthesisUtterance === "undefined") return;
  const line = new window.SpeechSynthesisUtterance(text);
  line.lang = lang;
  line.rate = 0.85;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(line);
}

/** Sideways places, so that whatever stands behind still peeks out: scenery first, then toys. */
const SCENERY_X = [-30, 30];
const TOY_X = [-8, 16];

/** A nearer piece is lower, bigger and covers the ones behind it. `i` counts from the front. */
function spot(i: number, dx: number) {
  const size = 112 - 10 * i;
  return { width: size, height: size, left: 130 - size / 2 + dx, bottom: 10 + 40 * i, zIndex: 10 - i, fontSize: size * 0.5 };
}

function Stage({ line, scenery, toys, label }: { line: string[]; scenery: StagePiece[]; toys: StagePiece[]; label?: string }) {
  return (
    <ol className="st-set" aria-label={label}>
      {line.map((id, i) => {
        const s = scenery.findIndex((p) => p.id === id);
        const t = toys.findIndex((p) => p.id === id);
        const piece = s >= 0 ? scenery[s]! : toys[t]!;
        return (
          <li key={id} className={s >= 0 ? "st-item st-scenery" : "st-item"} style={spot(i, s >= 0 ? SCENERY_X[s]! : TOY_X[t]!)} aria-label={piece.name}>
            <span aria-hidden="true">{piece.emoji}</span>
          </li>
        );
      })}
    </ol>
  );
}

/** Stage Swap: send the toys nearer or farther back until the stage matches the photo. */
export function StageGame({ scene, outcome, onAnswer }: SceneRendererProps<StageData>) {
  useGameStyles("w-stage", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { scenery, toys, goal, clues, words, skin, ui } = scene;
  const [line, setLine] = useState<string[]>(() => scenery.map((p) => p.id));
  const spoken = clues.join(" ");
  const ready = toys.every((t) => line.includes(t.id));

  useEffect(() => speak(spoken, words.lang), [spoken, words.lang]);

  /** One step nearer (-1) or farther (1). A waiting toy walks on at the very front or the very back. */
  const move = (toy: StagePiece, step: -1 | 1): void => {
    const at = line.indexOf(toy.id);
    const next = line.filter((id) => id !== toy.id);
    const to = at < 0 ? (step < 0 ? 0 : next.length) : at + step;
    next.splice(to, 0, toy.id);
    setLine(next);
    announce(`${toy.name}: ${step < 0 ? words.nearer : words.farther}`);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-stage">
      <div className="st-photo" role="img" aria-label={words.photo}>
        <div className="st-small" aria-hidden="true">
          <Stage line={goal} scenery={scenery} toys={toys} />
        </div>
      </div>
      <ul className="st-clues" aria-label={words.clues}>
        {clues.map((c) => (
          <li key={c}>{c}</li>
        ))}
      </ul>
      <button type="button" className="st-hear" onClick={() => speak(spoken, words.lang)}>
        {"🔊 "}
        {words.hear}
      </button>
      <div className="st-theatre">
        <span className="st-end">{words.back}</span>
        <Stage line={line} scenery={scenery} toys={toys} label={words.stage} />
        <span className="st-end">{words.front}</span>
      </div>
      <div className="st-toys">
        {toys.map((toy) => {
          const at = line.indexOf(toy.id);
          return (
            <div key={toy.id} className="st-toy">
              <span className="st-face" aria-hidden="true">
                {toy.emoji}
              </span>
              {at < 0 ? <span>{words.wings}</span> : null}
              <button type="button" className="st-move" aria-label={`${words.farther}: ${toy.name}`} disabled={locked || at === line.length - 1} onClick={() => move(toy, 1)}>
                {"⬆ "}
                {words.farther}
              </button>
              <button type="button" className="st-move" aria-label={`${words.nearer}: ${toy.name}`} disabled={locked || at === 0} onClick={() => move(toy, -1)}>
                {"⬇ "}
                {words.nearer}
              </button>
            </div>
          );
        })}
      </div>
      <button type="button" className="fg-go" disabled={locked || !ready} onClick={() => send(line.join(","))}>
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
