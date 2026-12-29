import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { TidyCartGame as TidyCartData } from "./types.js";

const CSS = `
.fg--w-tidycart .tc-cart{display:flex;flex-wrap:wrap;justify-content:center;gap:.4rem;width:min(96vw,680px);min-height:72px;align-self:center;padding:.6rem;border-radius:16px 16px 36px 36px;border:5px solid #8a5a2b;background:#fff8e7}
.fg--w-tidycart .tc-empty{margin:auto;font-weight:800;color:var(--ink)}
.fg--w-tidycart .tc-crates{display:flex;flex-wrap:wrap;justify-content:center;align-items:stretch;gap:.7rem}
.fg--w-tidycart .tc-crate{display:flex;flex-direction:column;align-items:center;gap:.4rem;width:208px;padding:.4rem;border-radius:12px;border:6px solid #8a5a2b;background:repeating-linear-gradient(0deg,#f6e3c2 0 26px,#eed3a6 26px 32px)}
.fg--w-tidycart button{min-width:52px;min-height:52px;border-radius:12px;font:inherit;font-weight:800;color:var(--ink);background:#fff;border:3px solid #8a5a2b;cursor:pointer}
.fg--w-tidycart button.tc-thing{width:52px;height:52px;padding:0;font-size:1.9rem;line-height:1}
.fg--w-tidycart button[aria-pressed="true"]{background:var(--c2);border-color:var(--c1)}
.fg--w-tidycart .tc-label{font-size:1.1rem;padding:0 .6rem;width:100%}
.fg--w-tidycart .tc-in{display:flex;flex-wrap:wrap;justify-content:center;align-content:flex-start;gap:.25rem;flex:1;min-height:56px}
.fg--w-tidycart .tc-slot{min-width:72px;font-size:1.6rem;border-style:dashed}
.fg--w-tidycart .tc-slot[data-full="true"]{border-style:solid;background:#fff8e7}
.fg--w-tidycart .tc-shelf,.fg--w-tidycart .tc-ask{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:.4rem;margin:0}
.fg--w-tidycart .tc-ask p{width:100%;margin:0;text-align:center;font-weight:800;color:var(--ink)}
.fg--w-tidycart button.fg-go{background:var(--c1);color:#fff}
.fg--w-tidycart button:disabled{cursor:default;opacity:.5}
.fg--w-tidycart button.tc-thing:disabled,.fg--w-tidycart .tc-slot:disabled{opacity:1}
`;

/** Sort and Count: sort the cart into crates, count each crate, then find the crate with the most or fewest. */
export function TidyCartGame({ scene, outcome, onAnswer }: SceneRendererProps<TidyCartData>) {
  useGameStyles("w-tidycart", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [inCrate, setInCrate] = useState<Record<string, string>>({});
  const [picked, setPicked] = useState<string | null>(null);
  const [counting, setCounting] = useState(false);
  const [placed, setPlaced] = useState<Record<string, number>>({});
  const [held, setHeld] = useState<number | null>(null);
  const [counted, setCounted] = useState<string[]>([]);
  const [top, setTop] = useState<string | null>(null);
  const { words, crates, things } = scene;
  const waiting = things.filter((t) => inCrate[t.id] === undefined);

  const put = (crate: string, name: string): void => {
    if (picked === null) return;
    setInCrate({ ...inCrate, [picked]: crate });
    announce(`${things.find((t) => t.id === picked)!.name}: ${name}`);
    setPicked(null);
  };

  const tapInCrate = (id: string): void => {
    if (counting) return setCounted((c) => (c.includes(id) ? c.filter((k) => k !== id) : [...c, id]));
    const next = { ...inCrate };
    delete next[id];
    setInCrate(next);
    announce(`${things.find((t) => t.id === id)!.name}: ${words.cart}`);
  };

  const sortAgain = (): void => {
    setCounting(false);
    setPlaced({});
    setCounted([]);
    setHeld(null);
    setTop(null);
  };

  const hang = (crate: string, name: string): void => {
    const next = { ...placed };
    if (held === null) delete next[crate];
    else next[crate] = held;
    setPlaced(next);
    setHeld(null);
    announce(`${words.sign} ${name}: ${next[crate] ?? "?"}`);
  };

  const allHung = crates.every((c) => placed[c.id] !== undefined);
  const ready = counting && allHung && (scene.ask === undefined || top !== null);

  const done = (): void => {
    if (things.some((t) => inCrate[t.id] !== t.crate)) return send("mixed");
    const size = (crate: string): number => things.filter((t) => t.crate === crate).length;
    const off = crates.find((c) => placed[c.id] !== size(c.id));
    if (off !== undefined) return send(`count-${off.id}`);
    const pairs = crates.map((c) => `${c.id}=${placed[c.id]!}`);
    if (scene.ask !== undefined) {
      const sizes = crates.map((c) => size(c.id));
      const best = scene.ask === "most" ? Math.max(...sizes) : Math.min(...sizes);
      if (size(top!) !== best) return send("top");
      pairs.push(`top=${top!}`);
    }
    send(pairs.join(","));
  };

  return (
    <GameShell skin={scene.skin} title={scene.ui["title"] ?? ""} outcome={outcome} ui={scene.ui} game="w-tidycart">
      {!counting && (
        <div className="tc-cart" role="group" aria-label={words.cart}>
          {waiting.map((t) => (
            <button key={t.id} type="button" className="tc-thing" disabled={locked} aria-label={t.name} aria-pressed={picked === t.id} onClick={() => setPicked(picked === t.id ? null : t.id)}>
              <span aria-hidden="true">{t.art}</span>
            </button>
          ))}
          {waiting.length === 0 && <p className="tc-empty">{words.empty}</p>}
        </div>
      )}
      <div className="tc-crates">
        {crates.map((c) => (
          <div key={c.id} className="tc-crate">
            <button type="button" className="tc-label" disabled={locked || counting} aria-label={`${words.put} ${c.name}`} onClick={() => put(c.id, c.name)}>
              <span aria-hidden="true">{c.art} </span>
              {c.name}
            </button>
            <div className="tc-in" role="group" aria-label={c.name}>
              {things
                .filter((t) => inCrate[t.id] === c.id)
                .map((t) => (
                  <button key={t.id} type="button" className="tc-thing" disabled={locked} aria-label={counted.includes(t.id) ? `${t.name}, ${words.counted}` : t.name} aria-pressed={counted.includes(t.id)} onClick={() => tapInCrate(t.id)}>
                    <span aria-hidden="true">{t.art}</span>
                  </button>
                ))}
            </div>
            {counting && (
              <button type="button" className="tc-slot" data-full={placed[c.id] !== undefined} disabled={locked} aria-label={placed[c.id] === undefined ? `${words.sign} ${c.name}` : `${words.sign} ${c.name}: ${placed[c.id]!}`} onClick={() => hang(c.id, c.name)}>
                {placed[c.id] ?? "?"}
              </button>
            )}
          </div>
        ))}
      </div>
      {!counting && (
        <button type="button" className="fg-go" disabled={locked || waiting.length > 0} onClick={() => setCounting(true)}>
          {words.count}
        </button>
      )}
      {counting && (
        <>
          <div className="tc-shelf" role="group" aria-label={words.shelf}>
            {scene.tiles.map((n) => (
              <button key={n} type="button" disabled={locked} aria-label={`${words.tile} ${n}`} aria-pressed={held === n} onClick={() => setHeld(held === n ? null : n)}>
                {n}
              </button>
            ))}
          </div>
          {scene.ask !== undefined && allHung && (
            <div className="tc-ask" role="group" aria-label={words.question}>
              <p>{words.question}</p>
              {crates.map((c) => (
                <button key={c.id} type="button" disabled={locked} aria-label={c.name} aria-pressed={top === c.id} onClick={() => setTop(c.id)}>
                  <span aria-hidden="true">{c.art}</span>
                </button>
              ))}
            </div>
          )}
          <button type="button" disabled={locked} onClick={sortAgain}>
            {words.again}
          </button>
          <button type="button" className="fg-go" disabled={locked || !ready} onClick={done}>
            {scene.ui["go"]}
          </button>
        </>
      )}
      {region}
    </GameShell>
  );
}
