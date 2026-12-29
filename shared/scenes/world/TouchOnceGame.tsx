import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { numberWords } from "../../world-games/text.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { TouchOnceGame as TouchOnceData } from "./types.js";

const CSS = `
.fg--w-touchonce .to-pond{position:relative;width:min(92vw,420px);aspect-ratio:100/85;border-radius:40px;border:4px solid var(--c1);background:color-mix(in srgb,var(--c1) 18%,white)}
.fg--w-touchonce .to-critter{position:absolute;width:52px;height:52px;padding:0;transform:translate(-50%,-50%);border:0;border-radius:50%;background:transparent;font-size:2.3rem;line-height:1;cursor:pointer}
.fg--w-touchonce .to-hop{animation:to-hop .35s ease}
@keyframes to-hop{50%{transform:translate(-50%,-75%) scale(1.15)}}
.fg--w-touchonce .to-star{position:absolute;right:-2px;top:-4px;font-size:1.2rem}
.fg--w-touchonce .to-tiny{font-size:.75rem;right:4px;top:2px}
.fg--w-touchonce .to-starred{z-index:1}
.fg--w-touchonce .to-cover{display:flex;align-items:center;justify-content:center;width:100%;height:100%;margin:0;font-size:4rem}
.fg--w-touchonce .to-talk{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:.8rem;min-height:70px}
.fg--w-touchonce .to-bubble{min-width:80px;margin:0;text-align:center;font-size:2.6rem;font-weight:800;color:var(--ink);border-radius:24px;border:4px solid var(--c2);background:#fff;padding:0 .8rem}
.fg--w-touchonce .to-only{margin:0;font-size:2.2rem;padding:.1rem .8rem;border-radius:14px;border:4px solid var(--c2);background:#fff}
.fg--w-touchonce .to-btn{min-height:52px;min-width:96px;padding:.3rem 1.2rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-size:1.3rem;font-weight:800;cursor:pointer}
.fg--w-touchonce .to-rack{display:flex;flex-wrap:wrap;justify-content:center;gap:.5rem;width:min(94vw,420px)}
.fg--w-touchonce .to-tag{width:60px;height:56px;border-radius:12px;border:3px solid var(--c1);background:#fff;color:var(--ink);font-size:1.7rem;font-weight:800;cursor:pointer;box-shadow:0 4px 0 rgba(0,0,0,.2)}
.fg--w-touchonce .to-tag[aria-pressed="true"]{background:var(--c2);transform:scale(1.08)}
.fg--w-touchonce button:disabled{opacity:.45;cursor:default}
`;

function speak(text: string, lang: string): void {
  if (typeof window.speechSynthesis === "undefined" || typeof window.SpeechSynthesisUtterance === "undefined") return;
  const line = new window.SpeechSynthesisUtterance(text);
  line.lang = lang;
  line.rate = 0.85;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(line);
}

/** Touch Once: touch each pond animal one time, then say how many while the pond is covered. */
export function TouchOnceGame({ scene, outcome, onAnswer }: SceneRendererProps<TouchOnceData>) {
  useGameStyles("w-touchonce", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { critters, tiny, only, rack, words, skin, ui } = scene;
  /** The animals touched, in order, each one only once. */
  const [touches, setTouches] = useState<number[]>([]);
  const [covered, setCovered] = useState(false);
  const [chosen, setChosen] = useState<number | undefined>(undefined);

  const say = (n: number): void => speak(numberWords(n, words.lang.startsWith("fr") ? "fr" : "en"), words.lang);

  const touch = (i: number): void => {
    if (touches.includes(i)) {
      announce(words.already);
      return;
    }
    const n = touches.length + 1;
    setTouches([...touches, i]);
    say(n);
    announce(String(n));
  };

  const restart = (): void => {
    setTouches([]);
    setCovered(false);
    setChosen(undefined);
  };

  const answer = (): string => {
    if (critters.some((c, i) => !c.target && touches.includes(i))) return "extra";
    if (critters.some((c, i) => c.target && !touches.includes(i))) return "missed";
    const total = critters.filter((c) => c.target).length;
    return chosen === total ? String(total) : chosen! < total ? "under" : "over";
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-touchonce">
      {only !== "" ? (
        <p className="to-only" aria-hidden="true">
          👉 {only}
        </p>
      ) : null}
      <div className="to-pond" role="group" aria-label={covered ? words.hidden : words.pond}>
        {covered ? (
          <p className="to-cover" aria-hidden="true">
            🍃🍃🍃
          </p>
        ) : (
          critters.map((c, i) => {
            const starred = touches.includes(i);
            return (
              <button
                key={i}
                type="button"
                className={`to-critter${starred ? " to-starred" : ""}`}
                style={{ left: `${c.x}%`, top: `${c.y}%` }}
                aria-label={starred ? `${c.name}, ${words.star}` : c.name}
                disabled={locked}
                onClick={() => touch(i)}
              >
                <span key={String(starred)} className={starred ? "to-hop" : undefined} aria-hidden="true" style={{ display: "inline-block" }}>
                  {c.emoji}
                </span>
                {starred ? (
                  <span className={`to-star${tiny ? " to-tiny" : ""}`} aria-hidden="true">
                    ⭐
                  </span>
                ) : null}
              </button>
            );
          })
        )}
      </div>
      <div className="to-talk">
        {!covered && touches.length > 0 ? (
          <p className="to-bubble" aria-hidden="true">
            {touches.length}
          </p>
        ) : null}
        {covered ? null : (
          <button type="button" className="to-btn" aria-label={words.done} disabled={locked || touches.length === 0} onClick={() => setCovered(true)}>
            <span aria-hidden="true">🍃 ✔</span>
          </button>
        )}
        <button type="button" className="to-btn" aria-label={words.again} disabled={locked || touches.length === 0} onClick={restart}>
          <span aria-hidden="true">↺</span>
        </button>
      </div>
      {covered ? (
        <>
          <div className="to-rack" role="group" aria-label={words.tags}>
            {rack.map((n) => (
              <button
                key={n}
                type="button"
                className="to-tag"
                disabled={locked}
                aria-pressed={chosen === n}
                aria-label={String(n)}
                onClick={() => {
                  setChosen(n);
                  say(n);
                  announce(String(n));
                }}
              >
                {n}
              </button>
            ))}
          </div>
          <button type="button" className="fg-go" disabled={locked || chosen === undefined} onClick={() => send(answer())}>
            {ui["go"]}
          </button>
        </>
      ) : null}
      {region}
    </GameShell>
  );
}
