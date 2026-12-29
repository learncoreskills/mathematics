import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { ShellPopGame as ShellPopData } from "./types.js";

const CSS = `
.fg--w-shellpop .sp-beach{box-sizing:border-box;width:min(96vw,340px);display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:0;padding:12px;list-style:none;border-radius:18px;background:#f1d9a3}
.fg--w-shellpop .sp-spot{display:flex;justify-content:center;align-items:center;min-height:84px}
.fg--w-shellpop .sp-shell{box-sizing:border-box;width:88px;min-height:84px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;border-radius:50% 50% 32% 32%;border:4px solid var(--c1);background:#fff;color:#1d1208;font-size:2rem;font-weight:900;cursor:pointer}
.fg--w-shellpop .sp-shell[aria-pressed="true"]{background:#fff3b0;border-color:var(--c2);transform:translateY(-5px)}
.fg--w-shellpop .sp-shell--ask{border-color:var(--c2);border-style:dashed;background:#fff3b0}
.fg--w-shellpop .sp-shell:disabled{cursor:default}
.fg--w-shellpop .sp-pearls{display:grid;grid-template-columns:repeat(5,7px);gap:3px;min-height:17px;align-content:start}
.fg--w-shellpop .sp-pearl{width:7px;height:7px;border-radius:50%;background:var(--c1)}
.fg--w-shellpop .sp-pop{width:44px;height:44px;border-radius:50%;border:3px dashed #a87f3c}
.fg--w-shellpop .sp-how,.fg--w-shellpop .sp-sum{margin:0;font-weight:700;color:var(--ink);text-align:center}
.fg--w-shellpop .sp-sum{font-size:1.3rem;min-height:1.6rem}
.fg--w-shellpop .sp-pad{width:min(96vw,340px);display:flex;flex-wrap:wrap;justify-content:center;gap:6px}
.fg--w-shellpop .sp-num{width:50px;height:50px;padding:0;border-radius:12px;border:3px solid var(--c1);background:#fff;color:#1d1208;font-size:1.5rem;font-weight:800;cursor:pointer}
`;

/** Shell Pair Pop: pop two shells that make 10; then, for shells left without a partner, say which number each needs. */
export function ShellPopGame({ scene, outcome, onAnswer }: SceneRendererProps<ShellPopData>) {
  useGameStyles("w-shellpop", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { mode, shells, asked, words, skin, ui } = scene;
  const [popped, setPopped] = useState<number[]>([]);
  const [picked, setPicked] = useState<number | null>(null);
  const [sum, setSum] = useState("");
  // How many partners have been named; undefined while pairs are still being popped.
  const [named, setNamed] = useState<number>();

  /** The popped pairs as "1+9 3+7", smallest first. */
  const pairsOf = (spots: number[]): string =>
    spots
      .map((i) => shells[i]!)
      .sort((a, b) => a - b)
      .filter((n, i, all) => i < all.length / 2 && n <= 5)
      .map((n) => `${String(n)}+${String(10 - n)}`)
      .join(" ");
  /** True when two of these shells still make 10. */
  const hasPair = (spots: number[]): boolean => spots.some((i) => spots.some((j) => i !== j && shells[i]! + shells[j]! === 10));
  const left = (spots: number[]): number[] => shells.map((_, i) => i).filter((i) => !spots.includes(i));

  const tap = (i: number): void => {
    if (locked) return;
    if (picked === null || picked === i) {
      setPicked(picked === i ? null : i);
      return;
    }
    const a = shells[picked]!;
    const b = shells[i]!;
    const line = `${String(a)} ${words.and} ${String(b)} ${words.make} ${String(a + b)}.`;
    setSum(line);
    announce(line);
    setPicked(null);
    if (a + b !== 10) {
      send(`${String(Math.min(a, b))}&${String(Math.max(a, b))}`);
      return;
    }
    const next = [...popped, picked, i];
    setPopped(next);
    // With a "no more pairs" button the child decides when the popping is over.
    if ((mode === "pop" || mode === "spare") && !hasPair(left(next))) send(pairsOf(next));
  };

  const noMore = (): void => {
    if (locked) return;
    setPicked(null);
    setSum("");
    if (hasPair(left(popped))) {
      send("early");
      return;
    }
    setNamed(0);
    announce(`${words.askBefore} ${String(asked[0])} ${words.askAfter}`);
  };

  const name = (guess: number): void => {
    if (locked || named === undefined) return;
    const n = asked[named]!;
    if (guess !== 10 - n) {
      send(`n${String(n)}:${String(guess)}`);
      return;
    }
    const line = `${String(n)} ${words.and} ${String(guess)} ${words.make} 10.`;
    setSum(line);
    const following = asked[named + 1];
    if (following === undefined) {
      announce(line);
      send([pairsOf(popped), ...asked.map((m) => `${String(m)}>${String(10 - m)}`)].join(" "));
      return;
    }
    setNamed(named + 1);
    announce(`${line} ${words.askBefore} ${String(following)} ${words.askAfter}`);
  };

  const asking = named === undefined ? undefined : asked[named];
  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-shellpop">
      <p className="sp-how">{asking === undefined ? words.how : `${words.askBefore} ${String(asking)} ${words.askAfter}`}</p>
      <ul className="sp-beach" aria-label={words.beach}>
        {shells.map((n, i) => (
          <li key={i} className="sp-spot">
            {popped.includes(i) ? (
              <span className="sp-pop" role="img" aria-label={words.popped} />
            ) : (
              <button
                type="button"
                className={`sp-shell${n === asking ? " sp-shell--ask" : ""}`}
                aria-label={`${words.shell} ${String(n)}${picked === i ? `, ${words.picked}` : ""}`}
                aria-pressed={picked === i}
                disabled={locked || named !== undefined}
                onClick={() => tap(i)}
              >
                <span aria-hidden="true">{n}</span>
                {mode === "pop" ? (
                  <span className="sp-pearls" aria-hidden="true">
                    {Array.from({ length: n }, (_, p) => (
                      <span key={p} className="sp-pearl" />
                    ))}
                  </span>
                ) : null}
              </button>
            )}
          </li>
        ))}
      </ul>
      <p className="sp-sum">{sum}</p>
      {mode === "pop" || mode === "spare" || outcome === "correct" ? null : named === undefined ? (
        <button type="button" className="fg-go" disabled={locked} onClick={noMore}>
          {words.none}
        </button>
      ) : (
        <div className="sp-pad">
          {Array.from({ length: 11 }, (_, g) => (
            <button key={g} type="button" className="sp-num" aria-label={`${words.number} ${String(g)}`} disabled={locked} onClick={() => name(g)}>
              {g}
            </button>
          ))}
        </div>
      )}
      {region}
    </GameShell>
  );
}
