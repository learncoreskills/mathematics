import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { WeekSongGame as WeekSongData } from "./types.js";

const CSS = `
.fg--w-weeksong .ws-how{margin:0;color:var(--ink);font-weight:800;text-align:center}
.fg--w-weeksong .ws-sky{display:flex;justify-content:center;gap:.4rem;width:min(96vw,600px);min-height:13rem;padding:.4rem;border-radius:20px;background:linear-gradient(#2d2a6b,#e9a36b 80%,#f2d08f)}
.fg--w-weeksong .ws-drop{display:flex;flex:1;min-width:0;flex-direction:column;align-items:center;gap:.25rem;animation:ws-fall 5s ease-in-out infinite alternate}
.fg--w-weeksong .ws-drop:nth-child(2){animation-delay:-2.5s}
.fg--w-weeksong .ws-drop:nth-child(3){animation-delay:-1.2s}
.fg--w-weeksong .ws-drop:nth-child(4){animation-delay:-3.7s}
.fg--w-weeksong .ws-drop:hover,.fg--w-weeksong .ws-drop:focus-within{animation-play-state:paused}
.fg--w-weeksong .ws-note{width:100%;max-width:8.5rem;min-height:4.6rem;padding:.2rem;border:3px solid var(--c1);border-radius:50% 50% 45% 45%;background:#fff;color:var(--ink);font-weight:900;font-size:.95rem;overflow-wrap:anywhere;cursor:pointer}
.fg--w-weeksong .ws-hear{min-width:48px;min-height:48px;border:2px solid #fff;border-radius:999px;background:var(--c2);font-size:1.2rem;cursor:pointer}
.fg--w-weeksong .ws-line{display:flex;flex-wrap:wrap;justify-content:center;gap:.3rem;margin:0;padding:.5rem;list-style:none;width:min(96vw,600px);border-block:3px solid #9a6a2c}
.fg--w-weeksong .ws-bar{display:flex;align-items:center;justify-content:center;min-width:5.4rem;min-height:3.2rem;padding:.2rem .3rem;border:3px dashed #9a6a2c;border-radius:14px;color:var(--ink);font-weight:900;font-size:.85rem}
.fg--w-weeksong .ws-bar[data-full="true"]{border-style:solid;background:color-mix(in srgb,var(--c2) 40%,white)}
.fg--w-weeksong .ws-first{min-height:48px;border:0;background:none;color:var(--ink);font:inherit;cursor:pointer}
.fg--w-weeksong .ws-actions{display:flex;flex-wrap:wrap;justify-content:center;gap:.6rem}
.fg--w-weeksong .ws-undo{min-height:52px;padding:.4rem 1.2rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
.fg--w-weeksong .ws-undo:disabled{opacity:.45;cursor:default}
@keyframes ws-fall{from{transform:translateY(0)}to{transform:translateY(4rem)}}
`;

/** Says a day aloud; silent where the browser has no speech. */
function speak(text: string, lang: string): void {
  if (typeof window.speechSynthesis === "undefined" || typeof window.SpeechSynthesisUtterance === "undefined") return;
  const line = new window.SpeechSynthesisUtterance(text);
  line.lang = lang;
  line.rate = 0.8;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(line);
}

/** Catch the Week Song: catch the drifting note that holds the next day, until the week has been sung. */
export function WeekSongGame({ scene, outcome, onAnswer }: SceneRendererProps<WeekSongData>) {
  useGameStyles("w-weeksong", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { start, waves, hide, friend, words, skin, ui } = scene;
  const [caught, setCaught] = useState<{ id: string; name: string }[]>([]);
  const wave = waves[caught.length];

  const take = (note: { id: string; name: string }): void => {
    if (locked) return;
    setCaught([...caught, note]);
    speak(note.name, words.lang);
    announce(`${words.caught} ${note.name}`);
  };

  /** The song up to its first wrong note: the days follow each other from the first one. */
  const sing = (): void => {
    const wrong = caught.findIndex((note, i) => Number(note.id) !== (Number(start.id) + i + 1) % 7);
    send((wrong < 0 ? caught : caught.slice(0, wrong + 1)).map((note) => note.id).join("|"));
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-weeksong">
      <p className="ws-how">{words.how}</p>
      <ol className="ws-line" aria-label={words.line}>
        <li className="ws-bar" data-full="true">
          <button type="button" className="ws-first" aria-label={`${words.first} ${start.name}`} onClick={() => speak(start.name, words.lang)}>
            {friend} {start.name} 🔊
          </button>
        </li>
        {waves.map((_, i) => {
          const note = caught[i];
          const hidden = note !== undefined && hide && outcome === "pending";
          return (
            <li key={i} className="ws-bar" data-full={note !== undefined}>
              {note === undefined ? <span role="img" aria-label={words.gap}>♪</span> : hidden ? <span role="img" aria-label={words.hidden}>🎵</span> : note.name}
            </li>
          );
        })}
      </ol>
      {wave !== undefined && (
        <div className="ws-sky" role="group" aria-label={words.sky}>
          {wave.map((note) => (
            <span key={`${String(caught.length)}-${note.id}`} className="ws-drop">
              <button type="button" className="ws-note" disabled={locked} aria-label={note.name} onClick={() => take(note)}>
                {note.name}
              </button>
              <button type="button" className="ws-hear" aria-label={`${words.hear} ${note.name}`} onClick={() => speak(note.name, words.lang)}>
                🔊
              </button>
            </span>
          ))}
        </div>
      )}
      <div className="ws-actions">
        <button type="button" className="ws-undo" disabled={locked || caught.length === 0} onClick={() => setCaught(caught.slice(0, -1))}>
          ↩ {ui["undo"]}
        </button>
        <button type="button" className="fg-go" disabled={locked || wave !== undefined} onClick={sing}>
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
