import { useEffect, useRef, useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { LanternGame as LanternData, LanternPiece } from "./types.js";

const CSS = `
.fg--w-lantern .ln-card{width:min(96vw,620px);padding:.6rem;border:4px solid var(--c1);border-radius:20px;background:#fff;display:flex;flex-direction:column;gap:.7rem;align-items:center;color:var(--ink)}
.fg--w-lantern .ln-title{margin:0;font-weight:800;text-align:center}
.fg--w-lantern .ln-key{display:flex;flex-wrap:wrap;justify-content:center;gap:.5rem;margin:0;padding:0;list-style:none}
.fg--w-lantern .ln-pair{display:grid;grid-template-columns:auto auto auto;align-items:center;justify-items:center;gap:.3rem;padding:.3rem .6rem;border-radius:14px;background:color-mix(in srgb,var(--c2) 30%,white);border:3px solid var(--c1);font-size:1.8rem}
.fg--w-lantern .ln-pair small{grid-column:1 / 4;font-size:.75rem;font-weight:800}
.fg--w-lantern .ln-eq{font-size:1.4rem;font-weight:800}
.fg--w-lantern .ln-row{display:flex;flex-wrap:wrap;justify-content:center;gap:.5rem;margin:0;padding:0;list-style:none}
.fg--w-lantern .ln-col{display:grid;justify-items:center;gap:.3rem}
.fg--w-lantern .ln-lamp{position:relative;min-width:54px;min-height:62px;margin-top:10px;display:grid;place-items:center;align-content:center;border-radius:18px 18px 26px 26px;background:color-mix(in srgb,var(--c1) 14%,white);border:3px solid var(--c1);font-size:1.9rem;line-height:1.1;transition:transform .15s ease,background .15s ease}
.fg--w-lantern .ln-lamp::before{content:"";position:absolute;top:-12px;left:50%;width:2px;height:10px;background:var(--c1)}
.fg--w-lantern .ln-lamp small{font-size:.7rem;font-weight:800}
.fg--w-lantern .ln-lit{transform:scale(1.2);background:var(--c2)}
.fg--w-lantern .ln-slot{width:54px;height:54px;display:grid;place-items:center;border:3px dashed var(--c1);border-radius:14px;background:#fff;font-size:1.8rem}
.fg--w-lantern .ln-slot--next{border-color:var(--ink);background:color-mix(in srgb,var(--c2) 35%,white)}
.fg--w-lantern .ln-slot--done{border-style:solid;animation:fg-pop .3s ease}
.fg--w-lantern .ln-pads{display:flex;flex-wrap:wrap;gap:.9rem;justify-content:center}
.fg--w-lantern .ln-pad{width:88px;height:88px;border-radius:50%;border:4px solid var(--c1);background:#fff;font-size:2.5rem;cursor:pointer;display:grid;place-items:center;box-shadow:0 6px 0 rgba(0,0,0,.22)}
.fg--w-lantern .ln-pad:active:not(:disabled){transform:translateY(3px);box-shadow:0 2px 0 rgba(0,0,0,.22)}
.fg--w-lantern .ln-actions{display:flex;gap:.8rem;flex-wrap:wrap;justify-content:center}
.fg--w-lantern .ln-btn{min-height:48px;padding:.3rem 1.2rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
.fg--w-lantern .ln-pad:disabled,.fg--w-lantern .ln-btn:disabled{opacity:.5;cursor:default}
.fg--w-lantern button:focus-visible{outline:4px solid var(--ink);outline-offset:2px}
`;

const STEP_MS = 450;
let audio: AudioContext | undefined;

/** A short soft tone; silent for a colour (tone 0) or where the browser has no audio. */
function tone(hz: number): void {
  if (hz <= 0) return;
  try {
    const AC = (window as unknown as { AudioContext?: typeof AudioContext }).AudioContext;
    if (AC === undefined) return;
    audio ??= new AC();
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.frequency.value = hz;
    gain.gain.setValueAtTime(0.15, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.3);
    osc.connect(gain).connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + 0.3);
  } catch {
    // No sound: the pictures carry the row.
  }
}

/** Lantern Concert: look up each lantern (or sound) in the key and tap its partner, one after the other. */
export function LanternGame({ scene, outcome, onAnswer }: SceneRendererProps<LanternData>) {
  useGameStyles("w-lantern", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [played, setPlayed] = useState<LanternPiece[]>([]);
  const [lit, setLit] = useState(-1);
  const timers = useRef<number[]>([]);
  const { row, key, pads, captions, words, skin, ui } = scene;
  const full = played.length >= row.length;

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  const play = (): void => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = row.map((b, i) =>
      window.setTimeout(() => {
        setLit(i);
        tone(b.tone);
      }, i * STEP_MS),
    );
    timers.current.push(window.setTimeout(() => setLit(-1), row.length * STEP_MS));
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-lantern">
      <div className="ln-card">
        <p className="ln-title">{words.key}</p>
        <ul className="ln-key" aria-label={words.key}>
          {key.map((p) => (
            <li key={p.from.id} className="ln-pair" aria-label={`${p.from.name} ${words.means} ${p.to.name}`}>
              <span aria-hidden="true">{p.from.emoji}</span>
              <span className="ln-eq" aria-hidden="true">
                =
              </span>
              <span aria-hidden="true">{p.to.emoji}</span>
              {captions ? (
                <small aria-hidden="true">
                  {p.from.name} = {p.to.name}
                </small>
              ) : null}
            </li>
          ))}
        </ul>
        <ol className="ln-row" aria-label={words.lane}>
          {row.map((b, i) => {
            const mine = played[i];
            return (
              <li key={i} className="ln-col" aria-label={`${i + 1}: ${b.name}, ${mine?.name ?? words.spot}`}>
                <span className={`ln-lamp${lit === i ? " ln-lit" : ""}`} aria-hidden="true">
                  {b.emoji}
                  {captions ? <small>{b.name}</small> : null}
                </span>
                <span className={`ln-slot${mine ? " ln-slot--done" : i === played.length ? " ln-slot--next" : ""}`} aria-hidden="true">
                  {mine?.emoji ?? ""}
                </span>
              </li>
            );
          })}
        </ol>
        <button type="button" className="ln-btn" disabled={locked} onClick={play}>
          {"🔊 "}
          {words.listen}
        </button>
      </div>
      <div className="ln-pads" role="group" aria-label={words.pads}>
        {pads.map((p) => (
          <button
            key={p.id}
            type="button"
            className="ln-pad"
            disabled={locked || full}
            aria-label={p.name}
            onClick={() => {
              tone(p.tone);
              setPlayed([...played, p]);
              announce(p.name);
            }}
          >
            <span aria-hidden="true">{p.emoji}</span>
          </button>
        ))}
      </div>
      <div className="ln-actions">
        <button type="button" className="ln-btn" disabled={locked || played.length === 0} onClick={() => setPlayed(played.slice(0, -1))}>
          {ui["undo"]}
        </button>
        <button type="button" className="fg-go" disabled={locked || !full} onClick={() => send(played.map((b) => b.id).join(","))}>
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
