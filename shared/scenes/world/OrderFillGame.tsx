import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { OrderFillGame as OrderFillData } from "./types.js";

type Fruit = OrderFillData["rows"][number]["id"];

const CSS = `
.fg--w-orderfill .of-board{width:min(96vw,540px);display:flex;flex-direction:column;gap:.6rem}
.fg--w-orderfill .of-card{margin:0;padding:.5rem .8rem;border:3px dashed var(--c2);border-radius:14px;background:#fffbe9;color:#222;list-style:none;font-weight:800;font-size:1.1rem}
.fg--w-orderfill .of-card li{display:flex;align-items:center;flex-wrap:wrap;gap:.3rem;min-height:36px}
.fg--w-orderfill .of-card svg{width:30px;height:30px}
.fg--w-orderfill .of-chart{padding:.5rem;border:4px solid var(--c1);border-radius:20px;background:#fff;color:#222;display:flex;flex-direction:column;gap:.5rem}
.fg--w-orderfill .of-key{display:flex;align-items:center;justify-content:center;gap:.3rem;margin:0;font-weight:800}
.fg--w-orderfill .of-head{display:flex;align-items:center;gap:.5rem;font-weight:800}
.fg--w-orderfill .of-head span{flex:1}
.fg--w-orderfill .of-head svg{width:34px;height:34px}
.fg--w-orderfill .of-strip{display:grid;grid-template-columns:repeat(10,minmax(0,1fr));margin:.2rem 0 0;padding:0;list-style:none;border-left:5px solid var(--ink)}
.fg--w-orderfill .of-strip li{aspect-ratio:1;border:1px dashed #bbb;display:grid;place-items:center}
.fg--w-orderfill .of-strip svg{width:90%;height:90%}
.fg--w-orderfill .of-step{width:52px;height:48px;border:3px solid var(--c1);border-radius:12px;background:#fff;color:#222;font-size:1.5rem;font-weight:800;cursor:pointer}
.fg--w-orderfill .of-crate{display:flex;justify-content:center;gap:.8rem;padding:.5rem;border:4px solid #8a5a2b;border-radius:14px;background:#d9a866}
.fg--w-orderfill .of-pick{width:72px;height:72px;padding:6px;border:3px solid #222;border-radius:14px;background:#fff;cursor:grab}
.fg--w-orderfill .of-pick[aria-pressed="true"]{outline:5px solid var(--ink);transform:translateY(-6px)}
.fg--w-orderfill .of-pick svg{width:100%;height:100%}
.fg--w-orderfill .of-undo{align-self:center;min-height:52px;padding:.2rem 1.2rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:#222;font-weight:800;cursor:pointer}
.fg--w-orderfill button:disabled{opacity:.5;cursor:default}
.fg--w-orderfill button:focus-visible{outline:4px solid var(--ink);outline-offset:2px}
`;

/** Each fruit differs in outline as well as colour. */
function Pic({ fruit }: { fruit: Fruit }) {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true">
      {fruit === "apple" && (
        <>
          <path d="M20 12C28 6 37 12 36 22S28 38 20 35C12 38 5 32 4 22S12 6 20 12Z" fill="#e5484d" stroke="#222" strokeWidth="2" />
          <path d="M20 12Q19 6 23 3" fill="none" stroke="#222" strokeWidth="2.5" />
          <path d="M22 7Q28 1 32 6Q27 11 22 7Z" fill="#2f9e44" stroke="#222" />
        </>
      )}
      {fruit === "plum" && (
        <>
          <ellipse cx="20" cy="23" rx="11" ry="15" fill="#2b6fd6" stroke="#222" strokeWidth="2" />
          <path d="M20 9Q14 18 19 37M20 8L22 2" fill="none" stroke="#222" strokeWidth="2" />
        </>
      )}
      {fruit === "lemon" && <path d="M2 20L8 17Q20 3 32 17L38 20L32 23Q20 37 8 23Z" fill="#ffd43b" stroke="#222" strokeWidth="2" />}
    </svg>
  );
}

/** Fill the Order Chart: carry fruit from the crate into the chart's rows, one picture for one fruit. */
export function OrderFillGame({ scene, outcome, onAnswer }: SceneRendererProps<OrderFillData>) {
  useGameStyles("w-orderfill", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { rows, crate, card, titles, many, words, skin, ui } = scene;
  const [held, setHeld] = useState<Fruit | null>(null);
  const [placed, setPlaced] = useState<{ row: Fruit; fruit: Fruit }[]>([]);
  const inRow = (row: Fruit) => placed.filter((p) => p.row === row);
  const name = (fruit: Fruit): string => crate.find((c) => c.id === fruit)!.name;

  const put = (row: Fruit, fruit: Fruit, label: string): void => {
    if (locked || inRow(row).length >= 10) return;
    setPlaced([...placed, { row, fruit }]);
    announce(`${label}: ${name(fruit)}`);
  };
  const takeFrom = (row: Fruit): void => {
    const at = placed.map((p) => p.row).lastIndexOf(row);
    setPlaced(placed.filter((_, i) => i !== at));
  };
  const answer = (): string =>
    rows.map((r) => `${r.id}:${crate.map((c) => String(inRow(r.id).filter((p) => p.fruit === c.id).length)).join(".")}`).join("-");

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-orderfill">
      <div className="of-board">
        <ul className="of-card" aria-label={words.card}>
          {card.map((line, i) => (
            <li key={i}>
              {line.kind === "total" ? (
                <span>{`${words.total}${words.colon} ${line.n} ${words.fruit}`}</span>
              ) : (
                <>
                  <Pic fruit={line.fruit} />
                  <span>
                    {`${titles[line.fruit]}${words.colon} `}
                    {line.kind === "num" && line.n}
                    {line.kind === "ask" && "?"}
                    {(line.kind === "more" || line.kind === "fewer") && `${line.n} ${words[line.kind]} ${many[line.than]}`}
                  </span>
                  {(line.kind === "more" || line.kind === "fewer") && <Pic fruit={line.than} />}
                </>
              )}
            </li>
          ))}
        </ul>
        <div className="of-chart">
          <p className="of-key">{words.key}</p>
          {rows.map((r) => (
            <div
              key={r.id}
              role="group"
              aria-label={r.name}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const fruit = crate.find((c) => c.id === e.dataTransfer.getData("text/plain"));
                if (fruit) put(r.id, fruit.id, r.name);
              }}
            >
              <div className="of-head">
                <Pic fruit={r.id} />
                <span>{titles[r.id]}</span>
                <button type="button" className="of-step" aria-label={r.take} disabled={locked || inRow(r.id).length === 0} onClick={() => takeFrom(r.id)}>
                  <span aria-hidden="true">−</span>
                </button>
                <button type="button" className="of-step" aria-label={r.add} disabled={locked || held === null || inRow(r.id).length >= 10} onClick={() => held && put(r.id, held, r.name)}>
                  <span aria-hidden="true">+</span>
                </button>
              </div>
              <ol className="of-strip">
                {Array.from({ length: 10 }, (_, i) => {
                  const item = inRow(r.id)[i];
                  return item ? (
                    <li key={i} aria-label={name(item.fruit)}>
                      <Pic fruit={item.fruit} />
                    </li>
                  ) : (
                    <li key={i} aria-hidden="true" />
                  );
                })}
              </ol>
            </div>
          ))}
        </div>
        <div className="of-crate" role="group" aria-label={words.crate}>
          {crate.map((c) => (
            <button
              key={c.id}
              type="button"
              className="of-pick"
              aria-label={c.pick}
              aria-pressed={held === c.id}
              disabled={locked}
              draggable={!locked}
              onDragStart={(e) => {
                e.dataTransfer.setData("text/plain", c.id);
                setHeld(c.id);
              }}
              onClick={() => {
                setHeld(c.id);
                announce(c.name);
              }}
            >
              <Pic fruit={c.id} />
            </button>
          ))}
        </div>
        <button type="button" className="of-undo" disabled={locked || placed.length === 0} onClick={() => setPlaced(placed.slice(0, -1))}>
          {ui["undo"]}
        </button>
      </div>
      <button type="button" className="fg-go" disabled={locked || placed.length === 0} onClick={() => send(answer())}>
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
