import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { moved } from "../../world-games/sizetrain.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { SizeTrainGame as TrainData } from "./types.js";

const CSS = `
.fg--w-sizetrain .st-sign{display:flex;align-items:flex-end;justify-content:center;gap:10px;padding:6px 14px;border:4px solid var(--c1);border-radius:16px;background:#fff;font-size:1.5rem;line-height:1}
.fg--w-sizetrain .st-step{display:block;height:14px;border-radius:4px;background:var(--c1)}
.fg--w-sizetrain .st-train{--u:min(1.1vw,6.5px);display:flex;flex-wrap:wrap;justify-content:center;align-items:flex-end;gap:3px;width:min(98vw,640px);padding:30px 0 6px;border-bottom:8px solid #8d6e63}
.fg--w-sizetrain .st-engine{font-size:2.2rem;line-height:1;align-self:flex-end}
.fg--w-sizetrain button.st-car{position:relative;min-width:48px;min-height:76px;padding:0;border:3px solid transparent;border-radius:12px;background:transparent;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;cursor:pointer}
.fg--w-sizetrain button.st-car[aria-pressed="true"]{border-color:var(--c2);background:color-mix(in srgb,var(--c2) 30%,white);transform:translateY(-14px)}
.fg--w-sizetrain .st-picking button.st-car:not([aria-pressed="true"]){border:3px dashed var(--c1)}
.fg--w-sizetrain button.st-car:disabled{cursor:default}
.fg--w-sizetrain .st-load{font-size:2.1rem;line-height:1.15}
.fg--w-sizetrain .st-box{display:block;height:26px;border:3px solid var(--ink);border-radius:7px;box-sizing:border-box}
.fg--w-sizetrain .st-flat{width:46px;height:14px;border-radius:4px}
.fg--w-sizetrain .st-wheels{display:flex;justify-content:space-between;width:100%;min-width:24px;padding:0 1px;box-sizing:border-box}
.fg--w-sizetrain .st-wheels i{width:10px;height:10px;border-radius:50%;background:var(--ink)}
.fg--w-sizetrain .st-under{display:flex;flex-direction:column;align-items:center}
.fg--w-sizetrain .st-flag{position:absolute;top:-28px;font-size:1.5rem}
.fg--w-sizetrain .st-tip{margin:0;font-weight:800;color:var(--ink);text-align:center}
.fg--w-sizetrain .st-actions{display:flex;gap:.8rem;flex-wrap:wrap;justify-content:center}
.fg--w-sizetrain .st-btn{min-width:56px;min-height:48px;padding:.3rem 1.1rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;font-size:1.1rem;cursor:pointer}
.fg--w-sizetrain .st-btn[aria-pressed="true"]{background:var(--c2)}
.fg--w-sizetrain .st-btn:disabled{opacity:.5}
`;

const PAINT: Record<string, string> = { red: "#e53935", blue: "#1e88e5", green: "#43a047", yellow: "#fdd835", purple: "#8e24aa" };
/** The sign's pictures, from a little to a lot. Length is shown by three bars of growing width instead. */
const SIGN: Record<"weight" | "capacity", [string, string]> = { weight: ["🪶", "🪨"], capacity: ["💧", "💧💧💧"] };

/** Wrong Carriage: tap the wagon that is out of place, then the place it belongs; on the longest trains, flag the middle. */
export function SizeTrainGame({ scene, outcome, onAnswer }: SceneRendererProps<TrainData>) {
  useGameStyles("w-sizetrain", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { attr, dir, flag, cars, words, skin, ui } = scene;
  const [history, setHistory] = useState<string[][]>([cars.map((c) => c.id)]);
  const [held, setHeld] = useState<string | null>(null);
  const [flagging, setFlagging] = useState(false);
  const [flagged, setFlagged] = useState<string | null>(null);
  const order = history[history.length - 1]!;
  const byId = new Map(cars.map((c) => [c.id, c]));
  const changed = order.join(",") !== history[0]!.join(",");
  const ready = changed && (!flag || flagged !== null);

  const tap = (id: string): void => {
    const name = byId.get(id)!.name;
    if (flagging) {
      setFlagged(id);
      setFlagging(false);
      announce(`${name}, ${words.flagged}`);
    } else if (held === null || held === id) {
      setHeld(held === null ? id : null);
      announce(name);
    } else {
      const next = moved(order, order.indexOf(held), order.indexOf(id));
      setHistory([...history, next]);
      setHeld(null);
      announce(next.map((x) => byId.get(x)!.name).join(", "));
    }
  };

  const submit = (): void => {
    const right = [...cars].sort((a, b) => (dir === "asc" ? a.v - b.v : b.v - a.v)).map((c) => c.id);
    const sent = order.join(",");
    // The flag only counts once the train is in order; before that the order is what needs another look.
    send(flag && sent === right.join(",") ? `${sent}|${flagged!}` : sent);
  };

  const steps = dir === "asc" ? [0, 1, 2] : [2, 1, 0];

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-sizetrain">
      <div className="st-sign" role="img" aria-label={words.rule}>
        <span>🚂</span>
        {attr === "length" ? (
          steps.map((s) => <span key={s} className="st-step" style={{ width: 14 + s * 18 }} />)
        ) : (
          <>
            <span>{SIGN[attr][dir === "asc" ? 0 : 1]}</span>
            <span>➡️</span>
            <span>{SIGN[attr][dir === "asc" ? 1 : 0]}</span>
          </>
        )}
      </div>
      <div className={`st-train${held === null ? "" : " st-picking"}`} role="group" aria-label={words.train}>
        <span className="st-engine" role="img" aria-label={words.engine}>
          🚂
        </span>
        {order.map((id, i) => {
          const car = byId.get(id)!;
          const long = attr === "length" ? `, ${words.length} ${car.v}` : "";
          const mark = flagged === id ? `, ${words.flagged}` : "";
          return (
            <button
              key={id}
              type="button"
              className="st-car"
              disabled={locked}
              aria-pressed={held === id}
              aria-label={`${car.name}${long}, ${words.place} ${i + 1}${mark}`}
              onClick={() => tap(id)}
            >
              {flagged === id ? (
                <span className="st-flag" aria-hidden="true">
                  🚩
                </span>
              ) : null}
              <span className="st-under" aria-hidden="true">
                {car.emoji === "" ? (
                  <span className="st-box" style={{ width: `calc(var(--u) * ${car.v})`, background: PAINT[id] }} />
                ) : (
                  <>
                    <span className="st-load">{car.emoji}</span>
                    <span className="st-box st-flat" style={{ background: "var(--c1)" }} />
                  </>
                )}
                <span className="st-wheels">
                  <i />
                  <i />
                </span>
              </span>
            </button>
          );
        })}
      </div>
      <p className="st-tip">{words.tip}</p>
      <div className="st-actions">
        {flag ? (
          <button
            type="button"
            className="st-btn"
            disabled={locked}
            aria-pressed={flagging}
            aria-label={words.flag}
            onClick={() => {
              setFlagging(!flagging);
              setHeld(null);
            }}
          >
            🚩
          </button>
        ) : null}
        <button
          type="button"
          className="st-btn"
          disabled={locked || history.length === 1}
          onClick={() => {
            setHistory(history.slice(0, -1));
            setHeld(null);
          }}
        >
          {ui["undo"]}
        </button>
        <button type="button" className="fg-go" disabled={locked || !ready} onClick={submit}>
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
