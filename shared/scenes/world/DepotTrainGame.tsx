import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { DepotBlock, DepotCar } from "../../world-games/depottrain.js";
import type { DepotTrainGame as DepotData } from "./types.js";

const CSS = `
.fg--w-depot .dp-track{display:flex;flex-wrap:wrap;justify-content:center;align-items:flex-end;gap:.5rem .2rem;width:min(96vw,560px);padding:.7rem .4rem;margin:0;list-style:none;border-radius:20px;background:#fff;border:4px solid var(--c1)}
.fg--w-depot .dp-track li{display:grid;place-items:end center;padding-bottom:5px;background:linear-gradient(#555,#555) bottom/100% 4px no-repeat}
.fg--w-depot .dp-engine{font-size:2.2rem;min-width:48px;line-height:1.3}
.fg--w-depot .dp-mark{min-width:48px;padding:0;border:0;background:transparent;cursor:pointer;border-top:6px solid transparent}
.fg--w-depot .dp-in{border-top-color:var(--c2)}
.fg--w-depot .dp-mark[aria-pressed="true"]{box-shadow:6px 0 0 var(--ink)}
.fg--w-depot .dp-car{display:grid;place-items:center;width:44px;height:44px;border-radius:10px 10px 4px 4px;border:3px solid #1b1b1b;font-size:1.5rem;line-height:1}
.fg--w-depot .dp-inner{display:grid;place-items:center;width:32px;height:32px;border-radius:50%;background:#fff}
.fg--w-depot .dp-empty{width:44px;height:44px;border-radius:10px;border:3px dashed #555}
.fg--w-depot .dp-new{animation:fg-pop .3s ease}
.fg--w-depot .dp-depot{display:flex;flex-wrap:wrap;gap:.7rem;justify-content:center;width:min(96vw,560px);padding:.6rem;border-radius:18px;background:color-mix(in srgb,var(--c1) 18%,white)}
.fg--w-depot .dp-stock{display:grid;justify-items:center;gap:.15rem;color:var(--ink);font-weight:800}
.fg--w-depot .dp-block{display:flex;align-items:center;min-height:60px;padding:.3rem .4rem;border:3px solid var(--c1);border-radius:14px;background:#fff;cursor:pointer;box-shadow:0 5px 0 rgba(0,0,0,.2)}
.fg--w-depot .dp-block .dp-car + .dp-car{margin-left:8px;position:relative}
.fg--w-depot .dp-block .dp-car + .dp-car::before{content:"";position:absolute;left:-11px;top:50%;width:8px;height:5px;background:#1b1b1b}
.fg--w-depot .dp-block:disabled{opacity:.4;cursor:default}
.fg--w-depot .dp-actions{display:flex;gap:.8rem;flex-wrap:wrap;justify-content:center}
.fg--w-depot .dp-undo{min-height:48px;padding:.3rem 1.2rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
`;

const FILL: Record<string, string> = { r: "#d8382e", b: "#1f4fbf", y: "#ffd21f", g: "#2f9e44" };

function Car({ car }: { car: DepotCar }) {
  return (
    <span className="dp-car" style={{ background: FILL[car.colour] }} aria-hidden="true">
      <span className="dp-inner">{car.load}</span>
    </span>
  );
}

/** Depot train: mark the part that repeats, then couple depot cars onto the train to the end of the track. */
export function DepotTrainGame({ scene, outcome, onAnswer }: SceneRendererProps<DepotData>) {
  useGameStyles("w-depot", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [part, setPart] = useState(0);
  const [placed, setPlaced] = useState<DepotBlock[]>([]);
  const { shown, stock, slots, words, skin, ui } = scene;
  const added = placed.flatMap((b) => b.cars);
  const free = slots - added.length;
  const left = (b: DepotBlock): number => b.count - placed.filter((p) => p.id === b.id).length;
  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-depot">
      <ol className="dp-track" aria-label={words.track}>
        <li className="dp-engine" aria-label={words.engine}>
          🚂
        </li>
        {shown.map((car, i) => (
          <li key={i}>
            <button
              type="button"
              className={`dp-mark${i < part ? " dp-in" : ""}`}
              disabled={locked}
              aria-pressed={part === i + 1}
              aria-label={`${words.car} ${i + 1}: ${car.name}`}
              onClick={() => setPart(part === i + 1 ? 0 : i + 1)}
            >
              <Car car={car} />
            </button>
          </li>
        ))}
        {added.map((car, i) => (
          <li key={`new-${i}`} className="dp-new" aria-label={car.name}>
            <Car car={car} />
          </li>
        ))}
        {Array.from({ length: free }, (_, i) => (
          <li key={`spot-${i}`} aria-label={words.spot}>
            <span className="dp-empty" />
          </li>
        ))}
        <li className="dp-engine" aria-hidden="true">
          🚧
        </li>
      </ol>
      <div className="dp-depot" role="group" aria-label={words.depot}>
        {stock.map((b) => (
          <span key={b.id} className="dp-stock">
            <button
              type="button"
              className="dp-block"
              disabled={locked || left(b) === 0 || b.cars.length > free}
              aria-label={b.name}
              aria-describedby={`dp-left-${b.id}`}
              onClick={() => {
                setPlaced([...placed, b]);
                announce(b.name);
              }}
            >
              {b.cars.map((car, i) => (
                <Car key={i} car={car} />
              ))}
            </button>
            <span id={`dp-left-${b.id}`}>
              {words.left} {left(b)}
            </span>
          </span>
        ))}
      </div>
      <div className="dp-actions">
        <button type="button" className="dp-undo" disabled={locked || placed.length === 0} onClick={() => setPlaced(placed.slice(0, -1))}>
          {ui["undo"]}
        </button>
        <button
          type="button"
          className="fg-go"
          disabled={locked || free > 0 || part === 0}
          onClick={() => send(`${part}:${added.map((c) => c.colour).join("")}`)}
        >
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
