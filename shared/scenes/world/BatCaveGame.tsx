import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { BatCaveGame as CaveData } from "./types.js";

const CSS = `
.fg--w-batcave .bc-film{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.4rem;width:min(92vw,460px);margin:0;padding:0;list-style:none}
.fg--w-batcave .bc-frame{display:grid;justify-items:center;align-content:start;gap:.2rem;padding:.4rem .2rem;border-radius:14px;border:4px solid var(--c1);background:#fff;color:var(--ink);font-weight:900;text-align:center}
.fg--w-batcave .bc-frame small{font-size:.8rem}
.fg--w-batcave .bc-num{font-size:1.7rem;line-height:1.1}
.fg--w-batcave .bc-pics{display:flex;flex-wrap:wrap;justify-content:center;max-width:7rem;font-size:1.1rem;line-height:1.2}
.fg--w-batcave .bc-cave{display:flex;flex-wrap:wrap;justify-content:center;align-content:center;gap:.15rem;width:min(86vw,300px);min-height:110px;padding:1.4rem .6rem .6rem;border-radius:50% 50% 14px 14px/70% 70% 14px 14px;border:6px solid var(--c1);background:#3c3552;color:#fff}
.fg--w-batcave .bc-rows{display:grid;grid-template-columns:repeat(5,2.4rem);gap:.2rem;justify-content:center}
.fg--w-batcave .bc-one{display:grid;place-items:center;width:2.4rem;height:2.2rem;border-radius:10px;background:#ece8f7;font-size:1.4rem}
.fg--w-batcave .bc-moved{outline:4px solid var(--c2);outline-offset:-2px;animation:fg-pop .3s ease}
.fg--w-batcave .bc-outside{display:flex;flex-wrap:wrap;justify-content:center;gap:.2rem;min-height:2.4rem;width:min(86vw,300px)}
.fg--w-batcave .bc-dark{font-size:2.4rem;font-weight:900}
.fg--w-batcave .bc-say{margin:0;padding:.2rem .8rem;border-radius:12px;background:#fff;color:var(--ink);font-weight:800;text-align:center}
.fg--w-batcave .bc-actions{display:flex;gap:.6rem;flex-wrap:wrap;justify-content:center}
.fg--w-batcave .bc-btn{min-height:52px;padding:.3rem 1.1rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:900;font-size:1rem;cursor:pointer}
.fg--w-batcave .bc-btn:disabled{opacity:.5;cursor:default}
.fg--w-batcave .bc-stones{display:grid;grid-template-columns:repeat(5,56px);gap:.4rem;justify-content:center}
.fg--w-batcave .bc-stone{min-height:48px;border-radius:40%;border:3px solid var(--c1);background:#fff;color:var(--ink);font-weight:900;font-size:1.2rem;cursor:pointer}
.fg--w-batcave .bc-stone[aria-pressed="true"]{background:var(--c2)}
`;

/** Hidden Start: run a cave story backwards to find the number that is missing. */
export function BatCaveGame({ scene, outcome, onAnswer }: SceneRendererProps<CaveData>) {
  useGameStyles("w-batcave", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [inside, setInside] = useState<number>(scene.now);
  const [stone, setStone] = useState<number>();
  const { mode, icon, draw, dark, max, now, words, skin, ui } = scene;
  const moved = scene.moved ?? 0;
  const before = scene.before ?? 0;
  const gone = mode === "gone";

  // The number the child is giving: the stone, or what the rewound cave says.
  const value = dark ? stone : inside === now ? undefined : gone ? inside - now : inside;

  const move = (step: 1 | -1): void => {
    const next = inside + step;
    setInside(next);
    announce(`${step > 0 ? words.sendIn : words.sendOut}. ${words.cave}: ${next}`);
  };

  const pictures = (count: number) =>
    draw ? (
      <span className="bc-pics" aria-hidden="true">
        {Array.from({ length: count }, (_, i) => (
          <span key={i}>{icon}</span>
        ))}
      </span>
    ) : (
      <span aria-hidden="true">{icon}</span>
    );

  const frame = (label: string, count: number | undefined, note?: string) => (
    <li className="bc-frame">
      <small>{label}</small>
      <span className="bc-num">{count ?? "?"}</span>
      {count === undefined ? <span aria-hidden="true">{icon}</span> : pictures(count)}
      {note === undefined ? null : <small>{note}</small>}
    </li>
  );

  /** The story run forwards from the child's number. */
  const replay = (): string => {
    const n = value ?? 0;
    if (gone) return n < 0 ? `${before} + ${-n} = ${before - n}` : `${before} − ${n} = ${before - n}`;
    if (mode === "in") return `${n} + ${moved} = ${n + moved}`;
    return n < moved ? `${n} − ${moved}` : `${n} − ${moved} = ${n - moved}`;
  };

  const dot = (key: string, changed: boolean) => (
    <span key={key} className={`bc-one${changed ? " bc-moved" : ""}`} aria-hidden="true">
      {icon}
    </span>
  );

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-batcave">
      <ol className="bc-film">
        {frame(words.first, gone ? before : undefined)}
        {frame(words.then, gone ? undefined : moved, mode === "in" ? `➡ ${words.cameIn}` : `${words.out} ➡`)}
        {frame(words.last, now)}
      </ol>
      {dark ? (
        <div className="bc-cave" role="img" aria-label={`${words.cave}: ?`}>
          <span className="bc-dark">?</span>
        </div>
      ) : (
        <>
          <div className="bc-cave" role="img" aria-label={`${words.cave}: ${inside}`}>
            <span className="bc-rows">{Array.from({ length: inside }, (_, i) => dot(`in${i}`, i >= now))}</span>
          </div>
          <div className="bc-outside" role="img" aria-label={`${words.outside}: ${Math.max(0, now - inside)}`}>
            {Array.from({ length: Math.max(0, now - inside) }, (_, i) => dot(`out${i}`, true))}
          </div>
        </>
      )}
      {locked && value !== undefined ? (
        <p className="bc-say">{`${words.replay} ${replay()}. ${words.ends} ${now}.`}</p>
      ) : (
        <p className="bc-say">{words.how}</p>
      )}
      {dark ? (
        <div className="bc-stones" role="group" aria-label={words.how}>
          {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
            <button key={n} type="button" className="bc-stone" aria-label={`${words.stone} ${n}`} aria-pressed={stone === n} disabled={locked} onClick={() => setStone(n)}>
              {n}
            </button>
          ))}
        </div>
      ) : (
        <div className="bc-actions">
          <button type="button" className="bc-btn" aria-label={words.sendIn} disabled={locked || inside >= max} onClick={() => move(1)}>
            {`＋ ${words.sendIn}`}
          </button>
          <button type="button" className="bc-btn" aria-label={words.sendOut} disabled={locked || inside <= 0} onClick={() => move(-1)}>
            {`－ ${words.sendOut}`}
          </button>
        </div>
      )}
      <div className="bc-actions">
        <button
          type="button"
          className="bc-btn"
          disabled={locked || (dark ? stone === undefined : inside === now)}
          onClick={() => {
            setInside(now);
            setStone(undefined);
          }}
        >
          {ui["undo"]}
        </button>
        <button type="button" className="fg-go" disabled={locked || value === undefined} onClick={() => send(String(value))}>
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
