import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { ShowHowGame as ShowHowData } from "./types.js";

const CSS = `
.fg--w-showhow .sh-owl{align-self:center;display:flex;align-items:center;gap:.6rem;min-height:64px;padding:.3rem 1rem;border:4px solid var(--c1);border-radius:18px;background:#fff;color:var(--ink);font-size:1.2rem;font-weight:800}
.fg--w-showhow .sh-owl b{font-size:2.2rem}
.fg--w-showhow .sh-board{position:relative;align-self:center;width:min(96vw,440px);aspect-ratio:1/.8;background:#fff;border:4px solid var(--c1);border-radius:18px}
.fg--w-showhow .sh-thing{position:absolute;transform:translate(-50%,-50%);width:52px;height:52px;padding:0;border:3px solid transparent;border-radius:50%;background:none;font-size:2rem;line-height:1;cursor:pointer}
.fg--w-showhow .sh-thing[aria-pressed="true"]{border-color:var(--c1);background:var(--c2)}
.fg--w-showhow .sh-thing:disabled{cursor:default}
.fg--w-showhow .sh-mark{position:absolute;left:50%;top:100%;transform:translate(-50%,-60%);white-space:nowrap;font-size:.95rem;font-weight:900;color:var(--ink);pointer-events:none}
.fg--w-showhow .sh-row{display:flex;flex-wrap:wrap;justify-content:center;gap:.5rem}
.fg--w-showhow .sh-btn{min-width:52px;min-height:52px;padding:.3rem .8rem;border:4px solid var(--c1);border-radius:14px;background:#fff;color:var(--ink);font-size:1.2rem;font-weight:800;cursor:pointer}
.fg--w-showhow .sh-btn[aria-pressed="true"]{background:var(--c2);box-shadow:0 0 0 4px var(--ink)}
.fg--w-showhow .sh-btn:disabled{cursor:default;opacity:.6}
`;

/** Says a number aloud as the owl counts, where the browser can. */
function speak(text: string, lang: string): void {
  if (typeof window.speechSynthesis === "undefined" || typeof SpeechSynthesisUtterance === "undefined") return;
  const line = new SpeechSynthesisUtterance(text);
  line.lang = lang;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(line);
}

/** Show Me How: touch each thing once while the owl counts, say what you counted, then say if Fox is right. */
export function ShowHowGame({ scene, outcome, onAnswer }: SceneRendererProps<ShowHowData>) {
  useGameStyles("w-showhow", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { pieces, numbered, rack, words, skin, ui } = scene;
  /** The things touched, in order; a thing touched again is counted again. */
  const [touches, setTouches] = useState<number[]>([]);
  const [telling, setTelling] = useState(false);
  const [said, setSaid] = useState<number | undefined>(undefined);

  const touch = (i: number): void => {
    const next = [...touches, i];
    setTouches(next);
    speak(String(next.length), words.lang);
    announce(`${words.owl}: ${String(next.length)}`);
  };

  const again = (): void => {
    setTouches([]);
    setTelling(false);
    setSaid(undefined);
  };

  const tell = (verdict: "yes" | "no"): void => {
    if (pieces.some((p, i) => p.target && !touches.includes(i))) send("missed");
    else if (touches.some((i) => !pieces[i]!.target)) send("other");
    else if (new Set(touches).size < touches.length) send("twice");
    else send(`${verdict}:${String(said)}`);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-showhow">
      <p className="sh-owl">
        <span aria-hidden="true">🦉</span>
        {telling ? words.ask : touches.length === 0 ? words.start : <b>{touches.length}</b>}
      </p>
      <div className="sh-board" role="group" aria-label={words.board}>
        {pieces.map((piece, i) => {
          const counts = touches.flatMap((t, at) => (t === i ? [at + 1] : []));
          // While telling, the numbers are put away: the child says what was counted.
          const mark = numbered && !telling ? counts.join(" ") : "🐾".repeat(telling ? Math.min(1, counts.length) : counts.length);
          return (
            <button
              key={`${String(piece.x)}-${String(piece.y)}`}
              type="button"
              className="sh-thing"
              style={{ left: `${String(piece.x)}%`, top: `${String(piece.y)}%` }}
              aria-pressed={counts.length > 0}
              aria-label={`${piece.name} ${String(i + 1)}${counts.length > 0 ? `, ${words.touched}` : ""}`}
              disabled={locked || telling}
              onClick={() => touch(i)}
            >
              <span aria-hidden="true">{piece.emoji}</span>
              <span className="sh-mark" aria-hidden="true">
                {mark}
              </span>
            </button>
          );
        })}
      </div>
      <div className="sh-row">
        <button type="button" className="sh-btn" disabled={locked || touches.length === 0} onClick={again}>
          {words.again}
        </button>
        {!telling && (
          <button type="button" className="fg-go" disabled={locked || touches.length === 0} onClick={() => setTelling(true)}>
            {words.done}
          </button>
        )}
      </div>
      {telling && (
        <>
          <div className="sh-row" role="group" aria-label={words.counted}>
            <strong>{words.counted} …</strong>
            {rack.map((m) => (
              <button key={m} type="button" className="sh-btn" disabled={locked} aria-pressed={said === m} aria-label={`${words.counted} ${String(m)}`} onClick={() => setSaid(m)}>
                {m}
              </button>
            ))}
          </div>
          <div className="sh-row">
            <button type="button" className="sh-btn" disabled={locked || said === undefined} onClick={() => tell("yes")}>
              🦊 👍 {words.yes}
            </button>
            <button type="button" className="sh-btn" disabled={locked || said === undefined} onClick={() => tell("no")}>
              🦊 👎 {words.no}
            </button>
          </div>
        </>
      )}
      {region}
    </GameShell>
  );
}
