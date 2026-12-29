import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { FracText, GameShell, useGameStyles, useSubmit } from "./GameShell.js";
import type { OrderTrainGame as Data } from "./types.js";

const CSS = `
.fg--order-train .ot-track{display:flex;align-items:flex-end;gap:6px;width:100%;min-height:92px;padding:.4rem .4rem .8rem;border-bottom:8px solid #7b4a2d;overflow-x:auto;background:repeating-linear-gradient(90deg,transparent 0 22px,rgba(123,74,45,.25) 22px 26px) bottom/100% 8px no-repeat}
.fg--order-train .engine{font-size:2.6rem;animation:ot-chug .6s ease-in-out infinite alternate}
.fg--order-train .ot-car{min-width:64px;min-height:64px;border:3px solid var(--ink);border-radius:12px 12px 6px 6px;background:var(--c1);color:#fff;font:inherit;font-size:1.25rem;font-weight:800;cursor:pointer;box-shadow:0 5px 0 rgba(0,0,0,.2);display:grid;place-items:center;animation:ot-in .45s cubic-bezier(.3,1.5,.5,1)}
.fg--order-train .ot-car.free{background:#fff;color:var(--ink);animation:none}
.fg--order-train .ot-car.free:hover:not(:disabled){transform:translateY(-6px)}
.fg--order-train .ot-yard{display:flex;flex-wrap:wrap;gap:.7rem;justify-content:center;min-height:70px}
.fg--order-train .ot-actions{display:flex;gap:.8rem;flex-wrap:wrap;justify-content:center}
.fg--order-train .ot-reset{min-height:48px;padding:.3rem 1.2rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
@keyframes ot-in{from{transform:translateX(120px) scale(.7);opacity:0}}
@keyframes ot-chug{to{transform:translateY(-3px)}}
`;

/** Order Train: pick the fraction cars one by one so the train runs in order. */
export function OrderTrainGame({ scene, outcome, onAnswer }: SceneRendererProps<Data>) {
  useGameStyles("order-train", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [line, setLine] = useState<string[]>([]);
  const { items, skin, ui } = scene;
  const byId = new Map(items.map((i) => [i.id, i]));
  const free = items.filter((i) => !line.includes(i.id));

  return (
    <GameShell skin={skin} title={scene.dir === "asc" ? (ui["asc"] ?? "") : (ui["desc"] ?? "")} outcome={outcome} game="order-train">
      <div className="ot-track" aria-label={ui["title"]}>
        <span className="engine" aria-hidden="true">
          🚂
        </span>
        {line.map((id) => (
          <span key={id} className="ot-car">
            <FracText text={byId.get(id)!.label} />
          </span>
        ))}
      </div>
      <div className="ot-yard" role="group" aria-label={ui["yard"]}>
        {free.map((it) => (
          <button
            key={it.id}
            type="button"
            className="ot-car free"
            disabled={locked}
            onClick={() => {
              setLine([...line, it.id]);
              announce(`${line.length + 1}: ${it.label}`);
            }}
          >
            <FracText text={it.label} />
          </button>
        ))}
      </div>
      <div className="ot-actions">
        <button type="button" className="ot-reset" disabled={locked || line.length === 0} onClick={() => setLine([])}>
          {ui["reset"]}
        </button>
        <button type="button" className="fg-go" disabled={locked || free.length > 0} onClick={() => send(line.join(","))}>
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
