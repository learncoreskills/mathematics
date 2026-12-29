import { useEffect, useRef, useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { EchoGame as EchoData, EchoPiece } from "./types.js";

const CSS = `
.fg--w-echo .ec-lane{display:flex;flex-wrap:wrap;justify-content:center;gap:.4rem;width:min(94vw,520px);padding:.7rem .5rem;margin:0;list-style:none;border-radius:20px;background:#fff;border:4px solid var(--c1)}
.fg--w-echo .ec-beat{min-width:52px;min-height:62px;display:grid;place-items:center;align-content:center;border-radius:14px;background:color-mix(in srgb,var(--c1) 14%,white);font-size:1.9rem;line-height:1.1;transition:transform .15s ease,background .15s ease}
.fg--w-echo .ec-beat small{font-size:.7rem;font-weight:800;color:var(--ink)}
.fg--w-echo .ec-lit{transform:scale(1.25);background:var(--c2)}
.fg--w-echo .ec-new{animation:fg-pop .3s ease;background:color-mix(in srgb,var(--c2) 40%,white)}
.fg--w-echo .ec-spot{border:3px dashed var(--c1);background:#fff}
.fg--w-echo .ec-bar{width:2px;align-self:stretch;background:var(--c1);margin:0 .25rem}
.fg--w-echo .ec-pads{display:flex;flex-wrap:wrap;gap:1rem;justify-content:center}
.fg--w-echo .ec-pad{width:92px;height:92px;border-radius:50%;border:4px solid var(--c1);background:#fff;font-size:2.6rem;cursor:pointer;display:grid;place-items:center;box-shadow:0 6px 0 rgba(0,0,0,.22)}
.fg--w-echo .ec-pad:hover:not(:disabled){transform:translateY(-3px)}
.fg--w-echo .ec-pad:active:not(:disabled){transform:translateY(3px);box-shadow:0 2px 0 rgba(0,0,0,.22)}
.fg--w-echo .ec-pad:disabled{opacity:.5}
.fg--w-echo .ec-actions{display:flex;gap:.8rem;flex-wrap:wrap;justify-content:center}
.fg--w-echo .ec-undo{min-height:48px;padding:.3rem 1.2rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
`;

const STEP_MS = 450;
let audio: AudioContext | undefined;

/** A short soft tone for a pad; silent where the browser has no audio. */
function tone(hz: number): void {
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
    // No sound: the lights and the pictures carry the beat.
  }
}

function Beat({ beat, captions, className }: { beat: EchoPiece; captions: boolean; className: string }) {
  return (
    <li className={className} aria-label={beat.name}>
      <span aria-hidden="true">{beat.emoji}</span>
      {captions ? <small aria-hidden="true">{beat.name}</small> : null}
    </li>
  );
}

/** Echo the beat: listen to the rhythm, then tap the pads to play its next beats. */
export function EchoGame({ scene, outcome, onAnswer }: SceneRendererProps<EchoData>) {
  useGameStyles("w-echo", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [played, setPlayed] = useState<EchoPiece[]>([]);
  const [lit, setLit] = useState(-1);
  const timers = useRef<number[]>([]);
  const { shown, pads, slots, captions, words, skin, ui } = scene;
  const full = played.length >= slots;
  const spots = Array.from({ length: slots - played.length }, (_, i) => i);

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  const listen = (): void => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = shown.map((b, i) =>
      window.setTimeout(() => {
        setLit(i);
        tone(b.tone);
      }, i * STEP_MS),
    );
    timers.current.push(window.setTimeout(() => setLit(-1), shown.length * STEP_MS));
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-echo">
      <ol className="ec-lane" aria-label={words.lane}>
        {shown.map((b, i) => (
          <Beat key={`s${i}`} beat={b} captions={captions} className={`ec-beat${lit === i ? " ec-lit" : ""}`} />
        ))}
        <li className="ec-bar" aria-hidden="true" />
        {played.map((b, i) => (
          <Beat key={`p${i}`} beat={b} captions={captions} className="ec-beat ec-new" />
        ))}
        {spots.map((i) => (
          <li key={`spot-${i}`} className="ec-beat ec-spot" aria-label={words.spot} />
        ))}
      </ol>
      <div className="ec-actions">
        <button type="button" className="ec-undo" disabled={locked} onClick={listen}>
          {"🔊 "}
          {words.listen}
        </button>
      </div>
      <div className="ec-pads" role="group" aria-label={words.pads}>
        {pads.map((p) => (
          <button
            key={p.id}
            type="button"
            className="ec-pad"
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
      <div className="ec-actions">
        <button type="button" className="ec-undo" disabled={locked || played.length === 0} onClick={() => setPlayed(played.slice(0, -1))}>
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
