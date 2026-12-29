import { useEffect, useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { judgeNote, runNote, NOTE_MAX, NOTE_SIZE, type Move } from "../../world-games/notedrive.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import { speak } from "./ToyRoomGame.js";
import type { NoteDriveGame as NoteData } from "./types.js";

const CSS = `
.fg--w-note .nd-board{display:grid;grid-template-columns:repeat(5,minmax(48px,64px));gap:4px;padding:10px;border-radius:22px;background:#8fc77a;border:4px solid var(--c1)}
.fg--w-note .nd-sq{position:relative;aspect-ratio:1;min-height:48px;border:2px solid #7a6a45;border-radius:12px;background:#f6e7bd;display:grid;place-items:center;font-size:1.9rem;line-height:1}
.fg--w-note .nd-trail{background:#f3cf7a}
.fg--w-note .nd-nose{position:absolute;inset:-6px;pointer-events:none;transition:transform .3s ease}
.fg--w-note .nd-nose::before{content:"";position:absolute;top:0;left:50%;margin-left:-11px;border:11px solid transparent;border-top:0;border-bottom:16px solid #d6336c}
.fg--w-note .nd-row{display:flex;flex-wrap:wrap;gap:.5rem;justify-content:center}
.fg--w-note .nd-btn{min-width:64px;min-height:56px;padding:.3rem 1.1rem;border:3px solid var(--c1);border-radius:18px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
.fg--w-note .nd-btn:disabled{cursor:default;opacity:.55}
.fg--w-note .nd-arrow{display:block;font-size:1.7rem;line-height:1.1}
.fg--w-note .nd-paper{min-width:min(320px,100%);padding:.5rem;border:3px dashed var(--c1);border-radius:14px;background:#fffdf0;color:var(--ink);text-align:center;font-weight:800}
.fg--w-note .nd-paper ol{display:flex;flex-wrap:wrap;gap:.4rem;justify-content:center;margin:.4rem 0 0;padding:0;list-style:none}
.fg--w-note .nd-paper li{padding:.25rem .6rem;border-radius:10px;background:#fff;border:2px solid var(--c2)}
@media (prefers-reduced-motion:reduce){.fg--w-note .nd-nose{transition:none}}
`;

const ARROW: Record<Move, string> = { F: "⬆", L: "↶", R: "↷" };

/** Drive the Robot: press forward and turn, read the note that builds up, then give it to the friend's robot. */
export function NoteDriveGame({ scene, outcome, onAnswer }: SceneRendererProps<NoteData>) {
  useGameStyles("w-note", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { start, heading, goal, rocks, live, words, ui, ariaLabel } = scene;
  const [moves, setMoves] = useState<Move[]>([]);
  const [step, setStep] = useState(0);

  const garden = { start, heading, goal, rocks };
  const { frames } = runNote(garden, moves);
  const ran = outcome !== "pending";
  // Before the note is given, the robot moves only when it is being driven live.
  const shown = ran ? Math.min(step, frames.length - 1) : live ? frames.length - 1 : 0;
  const frame = frames[shown]!;
  // The nose turns the short way round, so its angle counts on past a full turn.
  const angle = frames.slice(1, shown + 1).reduce((a, f, i) => a + (((f.heading - frames[i]!.heading + 5) % 4) - 1) * 90, heading * 90);
  const trail = new Set(frames.slice(0, shown).map((f) => f.at.join(",")));

  // Forward presses in a row are written as one line: "Forward 2".
  const lines: { move: Move; n: number }[] = [];
  for (const m of moves) {
    const last = lines.at(-1);
    if (m === "F" && last?.move === "F") last.n += 1;
    else lines.push({ move: m, n: 1 });
  }
  const lineText = (l: { move: Move; n: number }): string =>
    l.move === "F" ? `${words.forwardBy} ${String(l.n)}` : l.move === "L" ? words.left : words.right;
  const noteText = lines.length === 0 ? words.empty : lines.map(lineText).join(". ");

  useEffect(() => speak(ariaLabel, words.lang), [ariaLabel, words.lang]);

  // Once the note is given, the friend's robot starts again and follows it one move at a time.
  useEffect(() => {
    if (!ran || step >= frames.length - 1) return undefined;
    const timer = setTimeout(() => setStep(step + 1), 500);
    return () => clearTimeout(timer);
  }, [ran, step, frames.length]);

  const press = (move: Move): void => {
    const next = [...moves, move];
    if (live && runNote(garden, next).bumped) {
      announce(words.bump);
      return;
    }
    setMoves(next);
    announce(move === "F" ? words.forward : move === "L" ? words.left : words.right);
  };

  const place = (x: number, y: number): string => `${words.row} ${String(y + 1)}, ${words.column} ${String(x + 1)}`;
  const buttons: { move: Move; name: string }[] = [
    { move: "L", name: words.left },
    { move: "F", name: words.forward },
    { move: "R", name: words.right },
  ];

  return (
    <GameShell skin={scene.skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-note">
      <div className="nd-board" role="group" aria-label={words.board}>
        {Array.from({ length: NOTE_SIZE * NOTE_SIZE }, (_, i) => {
          const x = i % NOTE_SIZE;
          const y = Math.floor(i / NOTE_SIZE);
          const robot = frame.at[0] === x && frame.at[1] === y;
          const teddy = goal[0] === x && goal[1] === y;
          const rock = rocks.some((r) => r[0] === x && r[1] === y);
          const things = [
            robot ? `${words.robot} ${words.looks[frame.heading]!}` : "",
            teddy ? words.teddy : "",
            rock ? words.rock : "",
          ].filter((t) => t !== "");
          return (
            <div
              key={i}
              className={`nd-sq${trail.has(`${String(x)},${String(y)}`) ? " nd-trail" : ""}`}
              role={things.length > 0 ? "img" : undefined}
              aria-label={things.length > 0 ? `${things.join(", ")}, ${place(x, y)}` : undefined}
              data-thing={robot ? "robot" : teddy ? "teddy" : rock ? "rock" : undefined}
            >
              {robot ? (
                <>
                  <span aria-hidden="true">{teddy ? "🤖🧸" : "🤖"}</span>
                  <span className="nd-nose" style={{ transform: `rotate(${String(angle)}deg)` }} />
                </>
              ) : (
                <span aria-hidden="true">{teddy ? "🧸" : rock ? "🪨" : ""}</span>
              )}
            </div>
          );
        })}
      </div>
      <div className="nd-row">
        {buttons.map((b) => (
          <button
            key={b.move}
            type="button"
            className="nd-btn"
            aria-label={b.name}
            disabled={locked || moves.length >= NOTE_MAX}
            onClick={() => press(b.move)}
          >
            <span className="nd-arrow" aria-hidden="true">
              {ARROW[b.move]}
            </span>
            {b.name}
          </button>
        ))}
      </div>
      <div className="nd-paper">
        <span aria-hidden="true">📝 </span>
        {words.note}
        {lines.length === 0 ? (
          <p>{words.empty}</p>
        ) : (
          <ol aria-label={words.note}>
            {lines.map((l, i) => (
              <li key={i}>
                <span aria-hidden="true">{ARROW[l.move]} </span>
                {lineText(l)}
              </li>
            ))}
          </ol>
        )}
      </div>
      <div className="nd-row">
        <button type="button" className="nd-btn" disabled={locked || moves.length === 0} onClick={() => setMoves(moves.slice(0, -1))}>
          {ui["undo"]}
        </button>
        <button type="button" className="nd-btn" onClick={() => speak(noteText, words.lang)}>
          <span aria-hidden="true">🔊 </span>
          {words.hear}
        </button>
      </div>
      <button
        type="button"
        className="fg-go"
        disabled={locked || moves.length === 0}
        onClick={() => {
          announce(words.given);
          send(judgeNote(garden, moves));
        }}
      >
        {words.give}
      </button>
      {region}
    </GameShell>
  );
}
