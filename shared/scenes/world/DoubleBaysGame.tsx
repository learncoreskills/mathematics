import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { judgeBays, type BayPark } from "../../world-games/doublebays.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { DoubleBaysGame as DoubleBaysData } from "./types.js";

const CSS = `
.fg--w-doublebays .db-road,.fg--w-doublebays .db-bays,.fg--w-doublebays .db-keys,.fg--w-doublebays .db-actions{display:flex;flex-wrap:wrap;gap:.6rem;justify-content:center}
.fg--w-doublebays .db-road{min-height:64px;padding:.5rem;border-radius:18px;border-bottom:6px dashed var(--c1)}
.fg--w-doublebays .db-bay{display:flex;flex-direction:column;align-items:center;gap:.4rem;min-width:110px;padding:.5rem;border:4px solid var(--c1);border-top-width:12px;border-radius:18px;background:#fff;color:var(--ink)}
.fg--w-doublebays button.db-sign,.fg--w-doublebays button.db-car,.fg--w-doublebays button.db-key{min-width:48px;min-height:48px;padding:.3rem .7rem;border:3px solid var(--c1);border-radius:16px;background:#fff;color:var(--ink);font-size:1.3rem;font-weight:900;cursor:pointer}
.fg--w-doublebays button.db-car{display:flex;flex-direction:column;align-items:center;border-color:var(--ink)}
.fg--w-doublebays .db-car small{font-size:.95rem}
.fg--w-doublebays button[aria-pressed="true"]{background:color-mix(in srgb,var(--c2) 45%,white)}
.fg--w-doublebays button:disabled{cursor:default}
.fg--w-doublebays .db-pad{display:flex;flex-direction:column;align-items:center;gap:.4rem;font-weight:800;color:var(--ink)}
.fg--w-doublebays .db-keys{max-width:560px}
.fg--w-doublebays .db-line{margin:0;font-size:1.3rem;font-weight:900;text-align:center;color:var(--ink)}
.fg--w-doublebays .db-undo{min-height:48px;padding:.3rem 1.2rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
`;

const upTo = (n: number): number[] => Array.from({ length: n }, (_, i) => i + 1);

/** Near Double Bays: park each car at a close double, tag the step, then work out the numbers asked for. */
export function DoubleBaysGame({ scene, outcome, onAnswer }: SceneRendererProps<DoubleBaysData>) {
  useGameStyles("w-doublebays", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { bays, cars, ask, words, skin, ui } = scene;
  const [history, setHistory] = useState<BayPark[][]>([cars.map(() => ({}))]);
  const [chosen, setChosen] = useState<number>();
  const parks = history[history.length - 1]!;
  const park = chosen === undefined ? undefined : parks[chosen]!;
  const ready = parks.every((p) => p.bay !== undefined && p.more !== undefined && (ask !== "steps" || p.double !== undefined) && p.value !== undefined);

  const sum = (i: number): string => (ask === "missing" ? `${cars[i]!.a} + ? = ${cars[i]!.a + cars[i]!.b}` : `${cars[i]!.a} + ${cars[i]!.b}`);
  const bayLabel = (k: number): string => words.bay.replace("#", `${k} + ${k}`);
  const tag = (more: boolean): string => (more ? words.oneMore : words.oneLess);
  const valueWord = ask === "missing" ? words.number : words.total;
  const carName = (i: number): string => {
    const p = parks[i]!;
    return [
      `${words.car} ${sum(i)}`,
      p.bay === undefined ? "" : bayLabel(p.bay),
      p.more === undefined ? "" : tag(p.more),
      p.double === undefined ? "" : `${words.doubleValue} ${p.double}`,
      p.value === undefined ? "" : `${valueWord} ${p.value}`,
    ]
      .filter(Boolean)
      .join(", ");
  };

  /** A row of number keys for the chosen car. */
  const pad = (title: string, word: string, max: number, picked: number | undefined, change: (n: number) => BayPark) => (
    <div className="db-pad" role="group" aria-label={title}>
      <span aria-hidden="true">{title}</span>
      <div className="db-keys">
        {upTo(max).map((n) => (
          <button key={n} type="button" className="db-key" aria-label={`${word} ${n}`} aria-pressed={picked === n} disabled={locked} onClick={() => set(change(n), `${word} ${n}`)}>
            {n}
          </button>
        ))}
      </div>
    </div>
  );

  const set = (change: BayPark, spoken: string): void => {
    if (chosen === undefined) return;
    setHistory([...history, parks.map((p, i) => (i === chosen ? { ...p, ...change } : p))]);
    announce(spoken);
  };

  const car = (i: number) => {
    const p = parks[i]!;
    return (
      <button
        key={i}
        type="button"
        className="db-car"
        aria-label={carName(i)}
        aria-pressed={chosen === i}
        disabled={locked}
        onClick={() => {
          setChosen(i);
          announce(carName(i));
        }}
      >
        <span>🏎️ {sum(i)}</span>
        {p.more === undefined ? null : <small>{tag(p.more)}</small>}
        {p.double === undefined || p.bay === undefined ? null : (
          <small>
            {p.bay} + {p.bay} = {p.double}
          </small>
        )}
        {p.value === undefined ? null : <small>{ask === "missing" ? "? " : ""}= {p.value}</small>}
      </button>
    );
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-doublebays">
      <div className="db-road" role="group" aria-label={words.cars}>
        {cars.map((_, i) => (parks[i]!.bay === undefined ? car(i) : null))}
      </div>
      <div className="db-bays" role="group" aria-label={words.bays}>
        {bays.map((k) => (
          <div key={k} className="db-bay">
            <button
              type="button"
              className="db-sign"
              aria-label={bayLabel(k)}
              disabled={locked || chosen === undefined}
              onClick={() => set({ bay: k }, `${words.car} ${sum(chosen!)}, ${bayLabel(k)}`)}
            >
              🅿️ {k} + {k}
            </button>
            {cars.map((_, i) => (parks[i]!.bay === k ? car(i) : null))}
          </div>
        ))}
      </div>
      {park === undefined ? (
        <p className="db-line">{words.pickCar}</p>
      ) : (
        <>
          <p className="db-line">
            🏎️ {sum(chosen!)}
            {park.bay === undefined ? `: ${words.pickBay}` : ""}
          </p>
          <div className="db-pad" role="group" aria-label={words.pickStep}>
            <span aria-hidden="true">{words.pickStep}</span>
            <div className="db-keys">
              {[true, false].map((more) => (
                <button key={String(more)} type="button" className="db-key" aria-label={tag(more)} aria-pressed={park.more === more} disabled={locked} onClick={() => set({ more }, tag(more))}>
                  {tag(more)}
                </button>
              ))}
            </div>
          </div>
          {/* Numbers come only after the car is parked and tagged. */}
          {park.bay === undefined || park.more === undefined ? null : (
            <>
              {ask === "steps" ? pad(words.pickDouble, words.doubleValue, 20, park.double, (n) => ({ double: n })) : null}
              {ask === "steps" && park.double === undefined
                ? null
                : pad(ask === "missing" ? words.pickMissing : words.pickTotal, valueWord, ask === "missing" ? 10 : 20, park.value, (n) => ({ value: n }))}
            </>
          )}
        </>
      )}
      {outcome === "correct"
        ? cars.map((c, i) => {
            const k = parks[i]!.bay;
            return k === undefined ? null : (
              <p key={i} className="db-line">
                {c.a} + {c.b} = {k} + {k} {parks[i]!.more ? "+" : "−"} 1 = {c.a + c.b}
              </p>
            );
          })
        : null}
      <div className="db-actions">
        <button type="button" className="db-undo" disabled={locked || history.length === 1} onClick={() => setHistory(history.slice(0, -1))}>
          {ui["undo"]}
        </button>
        <button type="button" className="fg-go" disabled={locked || !ready} onClick={() => send(judgeBays(cars, parks, ask))}>
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
