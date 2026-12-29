import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { judgeDub } from "../../world-games/dub.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { DubGame as DubData } from "./types.js";

const CSS = `
.fg--w-dub .db-card{width:min(96vw,640px);padding:.6rem;border:4px solid var(--c1);border-radius:20px;background:#fff;display:flex;flex-direction:column;gap:.6rem;align-items:center;color:var(--ink)}
.fg--w-dub .db-title{margin:0;font-weight:800;text-align:center}
.fg--w-dub .db-row{display:flex;flex-wrap:wrap;justify-content:center;gap:.4rem;margin:0;padding:0;list-style:none}
.fg--w-dub .db-pair{display:grid;justify-items:center;gap:.25rem}
.fg--w-dub .db-move{font-size:2.2rem}
.fg--w-dub .db-spot{width:56px;height:60px;border:3px dashed var(--c2);border-radius:14px;background:#fff;color:var(--ink);font-size:2rem;cursor:pointer;padding:0}
.fg--w-dub .db-spot[aria-pressed="true"]{border:4px solid var(--ink);background:var(--c2)}
.fg--w-dub .db-spot--fixed{border-style:solid;border-color:var(--c1);cursor:default}
.fg--w-dub .db-pad{min-width:72px;min-height:68px;display:grid;justify-items:center;padding:.2rem .5rem;border:4px solid var(--c1);border-radius:18px;background:#fff;color:var(--ink);font-size:2rem;font-weight:800;cursor:pointer;box-shadow:0 4px 0 rgba(0,0,0,.22)}
.fg--w-dub .db-pad small{font-size:.85rem}
.fg--w-dub .db-undo{min-height:48px;padding:.2rem .9rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
.fg--w-dub .db-pad:disabled,.fg--w-dub .db-undo:disabled{opacity:.5;cursor:default}
.fg--w-dub button:focus-visible{outline:4px solid var(--ink);outline-offset:2px}
`;

/** Twin Show: build the dance's pattern again with other things, one under each move. */
export function DubGame({ scene, outcome, onAnswer }: SceneRendererProps<DubData>) {
  useGameStyles("w-dub", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { dance, pictures, check, words, skin, ui } = scene;
  const [row, setRow] = useState<string[]>(check.given);
  const [picked, setPicked] = useState(() => check.given.indexOf(""));
  // The spots filled so far, newest last, for "undo".
  const [done, setDone] = useState<number[]>([]);
  const pictureOf = (id: string) => pictures.find((p) => p.id === id)!;

  const place = (id: string): void => {
    const next = row.map((x, i) => (i === picked ? id : x));
    setRow(next);
    setDone([...done, picked]);
    // Move on to the next empty spot, going round to the start; stay put when the row is full.
    const order = next.map((_, k) => (picked + 1 + k) % next.length);
    setPicked(order.find((i) => next[i] === "") ?? picked);
    announce(pictureOf(id).name);
  };

  const undo = (): void => {
    const last = done[done.length - 1]!;
    setRow(row.map((x, i) => (i === last ? "" : x)));
    setDone(done.slice(0, -1));
    setPicked(last);
  };

  const submit = (): void => {
    const answer = row.join(".");
    // Many codes are right: a right row is sent as built, a slip is sent as its name so the help line can explain it.
    const verdict = judgeDub(check, answer);
    send(verdict === "ok" ? answer : verdict);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-dub">
      <div className="db-card">
        <p className="db-title">{words.twin}</p>
        <ol className="db-row" aria-label={words.twin}>
          {dance.map((move, i) => {
            const id = row[i];
            const fixed = check.given[i] !== "";
            const shown = id === "" ? words.empty : pictureOf(id!).name;
            return (
              <li key={i} className="db-pair">
                <span className="db-move" aria-hidden="true">
                  {move.emoji}
                </span>
                <button
                  type="button"
                  className={fixed ? "db-spot db-spot--fixed" : "db-spot"}
                  disabled={locked || fixed}
                  aria-pressed={!fixed && i === picked}
                  aria-label={`${words.move} ${i + 1}, ${move.name}: ${shown}${fixed ? `, ${words.stays}` : ""}`}
                  onClick={() => setPicked(i)}
                >
                  <span aria-hidden="true">{id === "" ? "" : pictureOf(id!).emoji}</span>
                </button>
              </li>
            );
          })}
        </ol>
        <div className="db-row" role="group" aria-label={words.add}>
          {pictures.map((p) => (
            <button key={p.id} type="button" className="db-pad" disabled={locked} aria-label={p.name} onClick={() => place(p.id)}>
              <span aria-hidden="true">{p.emoji}</span>
              <small aria-hidden="true">{p.name}</small>
            </button>
          ))}
          <button type="button" className="db-undo" disabled={locked || done.length === 0} onClick={undo}>
            {ui["undo"]}
          </button>
        </div>
      </div>
      <button type="button" className="fg-go" disabled={locked || row.includes("")} onClick={submit}>
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
