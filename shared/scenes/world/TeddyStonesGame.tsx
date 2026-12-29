import { useEffect, useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { judgeStones, stoneName, STONE_SIZE, STONE_STEP, turned, type StoneMove, type TurnSide } from "../../world-games/teddystones.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import { speak } from "./ToyRoomGame.js";
import type { TeddyStonesGame as StonesData } from "./types.js";

const CSS = `
.fg--w-stones .ts-call{margin:0;padding:.5rem 1.2rem;border:4px solid var(--c1);border-radius:18px;background:#fff;color:var(--ink);font-size:1.5rem;font-weight:800;text-align:center}
.fg--w-stones .ts-pond{display:grid;grid-template-columns:repeat(5,minmax(48px,64px));gap:6px;padding:10px;border-radius:22px;background:#7cc6e8;border:4px solid var(--c1)}
.fg--w-stones .ts-stone{position:relative;aspect-ratio:1;min-height:48px;padding:0;border:3px solid #6d6a63;border-radius:46%;background:#d9d4c7;display:grid;place-items:center;font-size:1.3rem;cursor:pointer}
.fg--w-stones .ts-stone:disabled{cursor:default;opacity:1}
.fg--w-stones .ts-here{background:#fff4c2;border-color:var(--ink)}
.fg--w-stones .ts-bear{font-size:2rem;line-height:1}
.fg--w-stones .ts-nose{position:absolute;inset:-7px;pointer-events:none;transition:transform .25s ease}
.fg--w-stones .ts-nose::before{content:"";position:absolute;top:0;left:50%;margin-left:-11px;border:11px solid transparent;border-top:0;border-bottom:16px solid #d6336c}
.fg--w-stones .ts-row{display:flex;flex-wrap:wrap;gap:.8rem;justify-content:center}
.fg--w-stones .ts-btn{min-width:64px;min-height:52px;padding:.3rem 1.1rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
.fg--w-stones .ts-btn:disabled{opacity:.4;cursor:default}
@media (prefers-reduced-motion:reduce){.fg--w-stones .ts-nose{transition:none}}
`;

const ARROW = { forward: "👣", left: "↶", right: "↷" };

/** Teddy's Stepping Stones: hear the route and do each call, hopping stone by stone and turning on the spot. */
export function TeddyStonesGame({ scene, outcome, onAnswer }: SceneRendererProps<StonesData>) {
  useGameStyles("w-stones", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { start, heading, prints, dots, calls, words, ui, ariaLabel } = scene;
  // Every hop and turn in order, with "next" where the child closed a call.
  const [log, setLog] = useState<(StoneMove | "next")[]>([]);

  let [x, y] = start;
  let facing = heading;
  // The nose turns the short way round, so its angle counts on past a full turn.
  let angle = heading * 90;
  const trail = new Set<string>();
  const done: StoneMove[][] = [[]];
  for (const m of log) {
    if (m === "next") {
      done.push([]);
      continue;
    }
    done[done.length - 1]!.push(m);
    if (typeof m === "number") {
      trail.add(`${x},${y}`);
      x += STONE_STEP[m]![0];
      y += STONE_STEP[m]![1];
    } else {
      facing = turned(facing, m);
      angle += m === "left" ? -90 : 90;
    }
  }
  const at = done.length - 1;
  const last = at === calls.length - 1;
  const idle = done[at]!.length === 0;
  const call = calls[Math.min(at, calls.length - 1)]!;
  // The first call comes with the instructions, which say how to hop and how to turn.
  const said = at === 0 ? `${ariaLabel} ${call.text}` : call.text;

  // Each new call is read aloud as it arrives.
  useEffect(() => speak(said, words.lang), [said, at, words.lang]);

  const face = (c: (typeof calls)[number]): string => `${ARROW[c.kind]} ${c.text}${dots && c.n > 0 ? ` ${"●".repeat(c.n)}` : ""}`;
  const turn = (side: TurnSide): void => {
    setLog([...log, side]);
    announce(`${words.teddy} ${words.looks[turned(facing, side)]!}`);
  };

  return (
    <GameShell skin={scene.skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-stones">
      <p className="ts-call" data-call={at}>
        <small>{`${words.call} ${String(at + 1)} / ${String(calls.length)}`}</small>
        <br />
        {face(call)}
      </p>
      <button type="button" className="ts-btn" onClick={() => speak(said, words.lang)}>
        <span aria-hidden="true">🔊 </span>
        {words.hear}
      </button>
      <div className="ts-pond" role="group" aria-label={words.stones}>
        {Array.from({ length: STONE_SIZE * STONE_SIZE }, (_, i) => {
          const sx = i % STONE_SIZE;
          const sy = Math.floor(i / STONE_SIZE);
          const here = sx === x && sy === y;
          const dir = STONE_STEP.findIndex(([dx, dy]) => sx === x + dx && sy === y + dy);
          return (
            <button
              key={i}
              type="button"
              className={`ts-stone${here ? " ts-here" : ""}`}
              disabled={locked || dir < 0}
              aria-label={here ? `${words.teddy} ${words.looks[facing]!}` : stoneName(words.stone, sx, sy)}
              onClick={() => {
                setLog([...log, dir as StoneMove]);
                announce(stoneName(words.stone, sx, sy));
              }}
            >
              {here ? (
                <>
                  <span className="ts-bear" aria-hidden="true">
                    🧸
                  </span>
                  <span className="ts-nose" data-facing={facing} style={{ transform: `rotate(${String(angle)}deg)` }} />
                </>
              ) : prints && trail.has(`${sx},${sy}`) ? (
                <span aria-hidden="true">🐾</span>
              ) : null}
            </button>
          );
        })}
      </div>
      <div className="ts-row">
        {(["left", "right"] as const).map((side) => (
          <button key={side} type="button" className="ts-btn" aria-label={words[side]} disabled={locked} onClick={() => turn(side)}>
            <span aria-hidden="true">{`${ARROW[side]} `}</span>
            {words[side]}
          </button>
        ))}
      </div>
      <div className="ts-row">
        <button type="button" className="ts-btn" disabled={locked || log.length === 0} onClick={() => setLog(log.slice(0, -1))}>
          {ui["undo"]}
        </button>
        {!last ? (
          <button type="button" className="ts-btn" disabled={locked || idle} onClick={() => setLog([...log, "next"])}>
            {words.next}
          </button>
        ) : (
          <button type="button" className="fg-go" disabled={locked || idle} onClick={() => send(judgeStones(calls, heading, done))}>
            {ui["go"]}
          </button>
        )}
      </div>
      {region}
    </GameShell>
  );
}
