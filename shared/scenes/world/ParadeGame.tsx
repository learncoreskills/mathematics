import { useState, type ReactElement } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { ParadeGame as ParadeData } from "./types.js";

const CSS = `
.fg--w-parade .pa-card{width:min(96vw,620px);padding:.6rem;border:4px solid var(--c1);border-radius:20px;background:#fff;display:flex;flex-direction:column;gap:.5rem;align-items:center}
.fg--w-parade .pa-street{display:flex;flex-wrap:wrap;justify-content:center;align-items:flex-start;gap:.25rem;margin:0;padding:0;list-style:none}
.fg--w-parade .pa-spot{min-width:40px;min-height:52px;display:grid;justify-items:center;align-content:start;border-radius:12px;background:color-mix(in srgb,var(--c1) 14%,white);font-size:1.8rem;line-height:1.3}
.fg--w-parade .pa-spot small{font-size:1.1rem}
.fg--w-parade .pa-flag{background:none;min-width:30px}
.fg--w-parade .pa-open{border:3px dashed var(--c2);background:color-mix(in srgb,var(--c2) 18%,white)}
.fg--w-parade .pa-bar{width:3px;align-self:stretch;background:var(--c1);margin:0 .2rem}
.fg--w-parade .pa-row{display:flex;flex-wrap:wrap;justify-content:center;gap:.6rem}
.fg--w-parade .pa-pad{width:60px;height:60px;border-radius:50%;border:4px solid var(--c1);background:#fff;font-size:1.9rem;cursor:pointer;box-shadow:0 4px 0 rgba(0,0,0,.22)}
.fg--w-parade .pa-dance,.fg--w-parade .pa-undo{min-height:52px;padding:.2rem .8rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
.fg--w-parade .pa-dance{font-size:1.5rem}
.fg--w-parade .pa-dance[aria-pressed="true"]{background:var(--c2);box-shadow:0 0 0 4px color-mix(in srgb,var(--c1) 45%,white)}
.fg--w-parade button:disabled{opacity:.5;cursor:default}
.fg--w-parade button:focus-visible{outline:4px solid var(--ink);outline-offset:2px}
`;

/** ABC Parade: send the next marchers into every line, then give each line the dance with the same repeating shape. */
export function ParadeGame({ scene, outcome, onAnswer }: SceneRendererProps<ParadeData>) {
  useGameStyles("w-parade", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { lines, animals, dances, add, bars, preview, words, skin, ui } = scene;
  const [added, setAdded] = useState<string[][]>(() => lines.map(() => []));
  const [chosen, setChosen] = useState<string[]>(() => lines.map(() => ""));
  const animalOf = (id: string) => animals.find((a) => a.id === id)!;
  const full = added.every((a) => a.length === add) && chosen.every((d) => d !== "");

  const setLine = (i: number, next: string[]): void => setAdded(added.map((a, j) => (j === i ? next : a)));

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-parade">
      {lines.map((line, i) => {
        const mine = added[i]!;
        const dance = dances.find((d) => d.id === chosen[i]);
        const spots: ReactElement[] = [
          <li key="flag" className="pa-spot pa-flag" aria-label={words.flag}>
            <span aria-hidden="true">🚩</span>
          </li>,
        ];
        for (let k = 0; k < line.shown.length + add; k++) {
          if (bars && k > 0 && k % 3 === 0) spots.push(<li key={`bar${k}`} className="pa-bar" aria-hidden="true" />);
          const id = k < line.shown.length ? line.shown[k]! : mine[k - line.shown.length];
          const animal = id === undefined ? undefined : animalOf(id);
          const move = preview && animal !== undefined ? dance?.moves[k % 3] : undefined;
          spots.push(
            <li
              key={k}
              className={`pa-spot${k >= line.shown.length ? " pa-open" : ""}`}
              aria-label={`${animal?.name ?? words.empty}${move !== undefined ? `, ${move.name}` : ""}`}
            >
              <span aria-hidden="true">{animal?.emoji ?? "❔"}</span>
              {move !== undefined ? <small aria-hidden="true">{move.emoji}</small> : null}
            </li>,
          );
        }
        return (
          <div key={i} className="pa-card" role="group" aria-label={`${words.line} ${i + 1}`}>
            <ol className="pa-street">{spots}</ol>
            <div className="pa-row" role="group" aria-label={words.waiting}>
              {line.pads.map((id) => (
                <button
                  key={id}
                  type="button"
                  className="pa-pad"
                  disabled={locked || mine.length >= add}
                  aria-label={animalOf(id).name}
                  onClick={() => {
                    setLine(i, [...mine, id]);
                    announce(animalOf(id).name);
                  }}
                >
                  <span aria-hidden="true">{animalOf(id).emoji}</span>
                </button>
              ))}
              <button type="button" className="pa-undo" disabled={locked || mine.length === 0} onClick={() => setLine(i, mine.slice(0, -1))}>
                {ui["undo"]}
              </button>
            </div>
            <div className="pa-row" role="group" aria-label={words.dance}>
              {dances.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  className="pa-dance"
                  disabled={locked}
                  aria-pressed={chosen[i] === d.id}
                  aria-label={d.moves.map((m) => m.name).join(", ")}
                  onClick={() => setChosen(chosen.map((c, j) => (j === i ? d.id : c)))}
                >
                  <span aria-hidden="true">{d.moves.map((m) => m.emoji).join("")}</span>
                </button>
              ))}
            </div>
          </div>
        );
      })}
      <button type="button" className="fg-go" disabled={locked || !full} onClick={() => send(added.map((a, i) => `${a.join(".")}:${chosen[i]}`).join("|"))}>
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
