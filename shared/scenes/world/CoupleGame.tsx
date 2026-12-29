import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { CoupleGame as Data } from "./types.js";

const CSS = `
.fg--w-couple .cp-track{display:flex;align-items:flex-end;justify-content:center;flex-wrap:wrap;gap:.35rem;width:min(96vw,560px);padding:.6rem .4rem .9rem;margin:0;border-bottom:8px solid #7b4a2d;background:repeating-linear-gradient(90deg,transparent 0 22px,rgba(123,74,45,.25) 22px 26px) bottom/100% 8px no-repeat}
.fg--w-couple .cp-engine{font-size:2.6rem;line-height:1;margin-right:.2rem}
.fg--w-couple .cp-wagon{min-width:56px;min-height:72px;padding:.2rem;border:3px solid var(--ink);border-bottom-width:7px;border-radius:12px 12px 6px 6px;background:#fff;color:var(--ink);font:inherit;font-size:2rem;line-height:1.1;cursor:pointer;display:grid;place-items:center}
.fg--w-couple .cp-wagon:hover:not(:disabled){transform:translateY(-3px)}
.fg--w-couple .cp-wagon:disabled{cursor:default}
.fg--w-couple .cp-empty{border-style:dashed;background:color-mix(in srgb,var(--c1) 10%,white);color:var(--c1);font-weight:900}
.fg--w-couple .cp-wagon[aria-pressed="true"]{background:color-mix(in srgb,var(--c2) 45%,white);transform:translateY(-8px) scale(1.08);box-shadow:0 6px 0 rgba(0,0,0,.2)}
.fg--w-couple .cp-depot{display:flex;flex-wrap:wrap;gap:1rem;justify-content:center}
.fg--w-couple .cp-car{min-width:92px;min-height:92px;padding:.2rem .5rem;border-radius:18px;border:4px solid var(--c1);background:#fff;color:var(--ink);font:inherit;font-size:2.6rem;cursor:pointer;display:grid;place-items:center;box-shadow:0 6px 0 rgba(0,0,0,.22)}
.fg--w-couple .cp-car:hover:not(:disabled){transform:translateY(-3px)}
.fg--w-couple .cp-car:active:not(:disabled){transform:translateY(3px);box-shadow:0 2px 0 rgba(0,0,0,.22)}
.fg--w-couple .cp-car:disabled{opacity:.5;cursor:default}
.fg--w-couple .cp-car small{font-size:.8rem;font-weight:800}
.fg--w-couple .cp-actions{display:flex;gap:.8rem;flex-wrap:wrap;justify-content:center}
`;

/** Mend the train: tap a wagon, then tap the instrument that goes in it; check when no wagon is empty. */
export function CoupleGame({ scene, outcome, onAnswer }: SceneRendererProps<Data>) {
  useGameStyles("w-couple", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { wagons, depot, words, skin, ui } = scene;
  const [train, setTrain] = useState<string[]>(wagons);
  const [chosen, setChosen] = useState<number | null>(null);
  const carOf = (id: string) => depot.find((c) => c.id === id);
  const full = train.every((id) => id !== "");

  const couple = (car: Data["depot"][number]): void => {
    if (chosen === null || locked) return;
    setTrain(train.map((id, i) => (i === chosen ? car.id : id)));
    announce(`${words.wagon} ${chosen + 1}: ${car.name}`);
    setChosen(null);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-couple">
      <div className="cp-track" role="group" aria-label={words.lane}>
        <span className="cp-engine" aria-hidden="true">
          🚂
        </span>
        {train.map((id, i) => {
          const car = carOf(id);
          return (
            <button
              key={i}
              type="button"
              className={`cp-wagon${car === undefined ? " cp-empty" : ""}`}
              aria-pressed={chosen === i}
              aria-label={`${words.wagon} ${i + 1}: ${car?.name ?? words.empty}`}
              disabled={locked}
              onClick={() => setChosen(chosen === i ? null : i)}
            >
              <span aria-hidden="true">{car?.emoji ?? "?"}</span>
            </button>
          );
        })}
      </div>
      <p className="fg-hint">{chosen === null ? words.pickWagon : words.pickCar}</p>
      <div className="cp-depot" role="group" aria-label={words.depot}>
        {depot.map((c) => (
          <button key={c.id} type="button" className="cp-car" aria-label={c.name} disabled={locked || chosen === null} onClick={() => couple(c)}>
            <span aria-hidden="true">{c.emoji}</span>
            <small aria-hidden="true">{c.name}</small>
          </button>
        ))}
      </div>
      <div className="cp-actions">
        <button type="button" className="fg-go" disabled={locked || !full} onClick={() => send(train.join(","))}>
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
