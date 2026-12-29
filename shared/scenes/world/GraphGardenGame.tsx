import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { GraphGardenGame as GraphGardenData } from "./types.js";

const CSS = `
.fg--w-graphgarden .gg-heap{display:flex;flex-wrap:wrap;justify-content:center;align-content:center;gap:.5rem;width:min(96vw,520px);min-height:76px;align-self:center;padding:.6rem;border-radius:24px;border:4px solid #7a9e4a;background:#e9f6dc}
.fg--w-graphgarden button{min-width:48px;min-height:48px;padding:0;border-radius:10px;font:inherit;font-size:2rem;line-height:1;color:var(--ink);background:#fff;border:3px solid var(--c1);cursor:pointer}
.fg--w-graphgarden .gg-card:nth-child(3n){transform:rotate(-9deg) translateY(5px)}
.fg--w-graphgarden .gg-card:nth-child(3n+1){transform:rotate(7deg) translateY(-4px)}
.fg--w-graphgarden button[aria-pressed="true"]{background:var(--c2);outline:4px solid var(--c1)}
.fg--w-graphgarden .gg-graph{display:flex;flex-direction:column;align-self:center;gap:6px;padding:.4rem;border-radius:12px;background:#fff8e7;max-width:100%;overflow-x:auto}
.fg--w-graphgarden .gg-row{display:flex;align-items:center;gap:2px}
.fg--w-graphgarden .gg-label{width:44px;font-size:2rem;text-align:center;border-right:6px solid var(--ink);margin-right:3px;line-height:48px}
.fg--w-graphgarden button.gg-square{width:48px;height:48px;flex:none;border:2px dashed #8a8a8a}
.fg--w-graphgarden button.gg-square[data-full="true"]{border:2px solid var(--c1)}
.fg--w-graphgarden .gg-ask{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:.8rem}
.fg--w-graphgarden .gg-ask p{width:100%;margin:0;text-align:center;font-weight:800;color:var(--ink)}
.fg--w-graphgarden .gg-ask button{width:72px;height:72px;font-size:2.6rem}
.fg--w-graphgarden button.fg-go{font-size:1.2rem;padding:0 1.6rem;border-radius:999px;background:var(--c1);color:#fff}
.fg--w-graphgarden button:disabled{cursor:default;opacity:.5}
.fg--w-graphgarden button.gg-square:disabled{opacity:1}
`;

/** Picture Graph Garden: put each fruit card on a square of the graph, then tap the fruit (or fruits) the question asks for. */
export function GraphGardenGame({ scene, outcome, onAnswer }: SceneRendererProps<GraphGardenData>) {
  useGameStyles("w-graphgarden", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { rows, cards, squares, ask, named, words } = scene;
  /** "row:square" -> card id */
  const [placed, setPlaced] = useState<Record<string, string>>({});
  const [held, setHeld] = useState<string | null>(null);
  const [chosen, setChosen] = useState<string[]>([]);
  const several = named !== "";

  const used = new Set(Object.values(placed));
  const heap = cards.filter((c) => !used.has(c.id));
  const rowOf = (id: string): GraphGardenData["rows"][number] => rows.find((r) => r.id === id)!;
  const fruitOf = (card: string): GraphGardenData["rows"][number] => rowOf(cards.find((c) => c.id === card)!.fruit);
  const squareIds = Array.from({ length: squares }, (_, i) => i);

  const put = (card: string, key: string, rowName: string, at: number): void => {
    if (locked || placed[key] !== undefined || used.has(card) || !cards.some((c) => c.id === card)) return;
    setPlaced({ ...placed, [key]: card });
    setHeld(null);
    announce(`${fruitOf(card).name}: ${rowName}, ${words.square} ${at + 1}`);
  };

  const takeBack = (key: string): void => {
    const next = { ...placed };
    delete next[key];
    setPlaced(next);
    setChosen([]);
  };

  const choose = (id: string): void => {
    if (!several) setChosen([id]);
    else setChosen(chosen.includes(id) ? chosen.filter((c) => c !== id) : [...chosen, id]);
  };

  const done = (): void => {
    const lines = rows.map((r) => ({ id: r.id, on: squareIds.map((i) => placed[`${r.id}:${i}`]) }));
    if (lines.some((l) => l.on.some((c) => c !== undefined && fruitOf(c).id !== l.id))) return send("wrong-row");
    const count: Record<string, number> = Object.fromEntries(lines.map((l) => [l.id, l.on.filter((c) => c !== undefined).length]));
    if (lines.some((l) => l.on.slice(0, count[l.id]).some((c) => c === undefined))) return send("gap");

    const high = ask !== "fewest" && ask !== "fewerThan";
    const side = high ? "fewer" : "more";
    const picked = rows.map((r) => r.id).filter((id) => chosen.includes(id));
    if (several) {
      if (picked.includes(named)) return send("named");
      const want = rows.filter((r) => (high ? count[r.id]! > count[named]! : count[r.id]! < count[named]!)).map((r) => r.id);
      if (picked.some((id) => !want.includes(id))) return send(side);
      if (picked.length < want.length) return send("missed");
    } else {
      const sizes = rows.map((r) => count[r.id]!);
      const mine = count[picked[0]!]!;
      if (mine !== (high ? Math.max(...sizes) : Math.min(...sizes))) {
        return send(sizes.some((s) => s > mine) && sizes.some((s) => s < mine) ? "middle" : side);
      }
    }
    send([...rows.map((r) => `${r.id}=${count[r.id]}`), `top=${picked.join("+")}`].join(","));
  };

  return (
    <GameShell skin={scene.skin} title={scene.ui["title"] ?? ""} outcome={outcome} ui={scene.ui} game="w-graphgarden">
      <div className="gg-heap" role="group" aria-label={words.heap}>
        {heap.map((c) => (
          <button
            key={c.id}
            type="button"
            className="gg-card"
            disabled={locked}
            draggable={!locked}
            aria-label={fruitOf(c.id).name}
            aria-pressed={held === c.id}
            onClick={() => setHeld(held === c.id ? null : c.id)}
            onDragStart={(e) => e.dataTransfer.setData("text/plain", c.id)}
          >
            <span aria-hidden="true">{fruitOf(c.id).art}</span>
          </button>
        ))}
      </div>
      <div className="gg-graph" role="group" aria-label={words.graph}>
        {rows.map((r) => (
          <div key={r.id} className="gg-row">
            <span className="gg-label" role="img" aria-label={r.rowName}>
              {r.art}
            </span>
            {squareIds.map((i) => {
              const key = `${r.id}:${i}`;
              const card = placed[key];
              const name = `${r.rowName}, ${words.square} ${i + 1}`;
              return (
                <button
                  key={key}
                  type="button"
                  className="gg-square"
                  disabled={locked}
                  data-full={card !== undefined}
                  aria-label={card === undefined ? name : `${name}: ${fruitOf(card).name}`}
                  onClick={() => (card !== undefined ? takeBack(key) : held !== null && put(held, key, r.rowName, i))}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    put(e.dataTransfer.getData("text/plain"), key, r.rowName, i);
                  }}
                >
                  <span aria-hidden="true">{card === undefined ? "" : fruitOf(card).art}</span>
                </button>
              );
            })}
          </div>
        ))}
      </div>
      {heap.length === 0 && (
        <div className="gg-ask" role="group" aria-label={words.answer}>
          <p>{words.answer}</p>
          {rows.map((r) => (
            <button key={r.id} type="button" disabled={locked} aria-label={r.name} aria-pressed={chosen.includes(r.id)} onClick={() => choose(r.id)}>
              <span aria-hidden="true">{r.art}</span>
            </button>
          ))}
        </div>
      )}
      <button type="button" className="fg-go" disabled={locked || heap.length > 0 || chosen.length === 0} onClick={done}>
        {scene.ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
