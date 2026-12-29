import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { judgeSplit, repeatedPair, type SplitLine } from "../../world-games/splitstick.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { SplitStickGame as SplitStickData } from "./types.js";

const CSS = `
.fg--w-splitstick .ss-rule{margin:0;padding:.3rem .9rem;border-radius:18px;background:#fff7c2;border:3px solid #c99a00;color:var(--ink);font-weight:900;text-align:center}
.fg--w-splitstick .ss-bank{display:flex;align-items:stretch;justify-content:center;gap:6px;width:min(94vw,460px);padding:10px 6px;border-radius:22px;background:#cfeefc;border:4px solid var(--c1)}
.fg--w-splitstick .ss-side{display:grid;justify-items:center;align-content:start;gap:4px;flex:1 1 0;min-width:0;color:var(--ink);font-weight:800}
.fg--w-splitstick .ss-face{font-size:2.2rem;line-height:1.1}
.fg--w-splitstick .ss-pile{display:grid;grid-template-columns:repeat(5,24px);gap:4px;justify-content:center;align-content:start;min-height:52px}
.fg--w-splitstick .ss-pebble{width:24px;height:22px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#d8d2c8,#6f675c)}
.fg--w-splitstick .ss-leaf{display:grid;place-items:center;width:136px;height:52px;border-radius:50% 12px;background:#7cbf5a;border:3px solid #3f8f4a;font-size:1.6rem}
.fg--w-splitstick .ss-stick{flex:0 0 12px;border-radius:6px;background:#8a5a2b}
.fg--w-splitstick .ss-slide{display:flex;align-items:center;gap:8px;width:min(94vw,460px)}
.fg--w-splitstick .ss-slide input{flex:1;min-width:0;height:48px;accent-color:#8a5a2b}
.fg--w-splitstick .ss-row{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:6px;color:var(--ink);font-weight:800}
.fg--w-splitstick .ss-num{min-width:50px;min-height:50px;border-radius:14px;border:3px solid #6b6256;background:#fff;color:var(--ink);font-size:1.4rem;font-weight:900;cursor:pointer}
.fg--w-splitstick .ss-num[aria-pressed="true"]{border-color:#c99a00;background:#fff7c2;box-shadow:0 0 0 3px #c99a00}
.fg--w-splitstick .ss-btn{min-height:50px;min-width:50px;padding:0 1rem;border-radius:999px;border:4px solid var(--c1);background:#fff;color:var(--ink);font-size:1.15rem;font-weight:800;cursor:pointer}
.fg--w-splitstick .ss-btn:disabled,.fg--w-splitstick .ss-num:disabled{opacity:.45;cursor:default}
.fg--w-splitstick .ss-list{display:grid;gap:4px;margin:0;padding:0;list-style:none;font-size:1.4rem;font-weight:900;color:var(--ink);text-align:center}
.fg--w-splitstick .ss-list li{min-width:11rem;padding:2px 10px;border-radius:12px;border:3px dashed #8a5a2b;background:#f6dfb3}
.fg--w-splitstick .ss-how{margin:0;color:var(--ink);font-weight:800;text-align:center}
`;

/** Pebble Split: move the stick, record the two parts, and find different ways to split the same number. */
export function SplitStickGame({ scene, outcome, onAnswer }: SceneRendererProps<SplitStickData>) {
  useGameStyles("w-splitstick", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { whole, want, hidden, every, start, words, skin, ui } = scene;
  const [at, setAt] = useState(start);
  const [otter, setOtter] = useState<number | null>(null);
  const [beaver, setBeaver] = useState<number | null>(null);
  const [lines, setLines] = useState<SplitLine[]>([]);

  const parts = Array.from({ length: whole - 1 }, (_, i) => i + 1);
  // Every way: room to keep a way twice by mistake. Otherwise exactly as many lines as ways asked for.
  const room = every ? whole - 1 : want;
  const ready = beaver !== null && (hidden || otter !== null) && lines.length < room;

  // The rule about swapped parts, said with the child's own pair and only once they have repeated it.
  const ruleFor = (kept: SplitLine[]): string | null => {
    const pair = repeatedPair(whole, kept);
    if (!pair) return null;
    const [a, b] = pair;
    return (a === b ? words.twice : words.rule).replace(/%a/g, String(a)).replace(/%b/g, String(b));
  };
  const rule = ruleFor(lines);

  const move = (to: number) => {
    const next = Math.min(whole - 1, Math.max(1, to));
    if (next === at) return;
    setAt(next);
    setOtter(null);
    setBeaver(null);
    announce(`${words.otter}: ${String(next)}`);
  };
  const keep = () => {
    if (!ready || beaver === null) return;
    const line: SplitLine = { at, otter: hidden ? null : otter, beaver };
    setLines((old) => [...old, line]);
    setOtter(null);
    setBeaver(null);
    announce(ruleFor([...lines, line]) ?? `${words.kept}: ${String(line.otter ?? line.at)} ${words.and} ${String(line.beaver)}`);
  };

  const pile = (count: number) => (
    <span className="ss-pile" role="img" aria-label={`${words.pile}: ${String(count)}`}>
      {Array.from({ length: count }, (_, i) => (
        <span key={i} className="ss-pebble" />
      ))}
    </span>
  );
  const cards = (name: string, picked: number | null, pick: (n: number) => void) => (
    <div className="ss-row" role="group" aria-label={name}>
      <span>{name}</span>
      {parts.map((n) => (
        <button
          key={n}
          type="button"
          className="ss-num"
          aria-label={`${name} ${String(n)}`}
          aria-pressed={picked === n}
          disabled={locked}
          onClick={() => pick(n)}
        >
          {n}
        </button>
      ))}
    </div>
  );

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-splitstick">
      <div className="ss-bank">
        <div className="ss-side">
          <span className="ss-face" aria-hidden="true">
            🦦
          </span>
          <span>{words.otter}</span>
          {pile(at)}
        </div>
        <span className="ss-stick" aria-hidden="true" />
        <div className="ss-side">
          <span className="ss-face" aria-hidden="true">
            🦫
          </span>
          <span>{words.beaver}</span>
          {hidden ? (
            <span className="ss-leaf" role="img" aria-label={words.hiddenPile}>
              <span aria-hidden="true">🍃</span>
            </span>
          ) : (
            pile(whole - at)
          )}
        </div>
      </div>
      <div className="ss-slide">
        <button type="button" className="ss-btn" aria-label={words.left} disabled={locked || at <= 1} onClick={() => move(at - 1)}>
          ◀
        </button>
        <input
          type="range"
          min={1}
          max={whole - 1}
          value={at}
          aria-label={words.stick}
          aria-valuetext={`${words.otter}: ${String(at)}`}
          disabled={locked}
          onChange={(e) => move(Number(e.target.value))}
        />
        <button type="button" className="ss-btn" aria-label={words.right} disabled={locked || at >= whole - 1} onClick={() => move(at + 1)}>
          ▶
        </button>
      </div>
      {!hidden && cards(words.otter, otter, setOtter)}
      {cards(words.beaver, beaver, setBeaver)}
      <button type="button" className="ss-btn" disabled={locked || !ready} onClick={keep}>
        {words.keep}
      </button>
      <ul className="ss-list" aria-label={words.kept}>
        {Array.from({ length: every ? lines.length : want }, (_, i) => {
          const line = lines[i];
          return (
            <li key={i}>
              {whole} = {line ? (line.otter ?? line.at) : "…"} + {line ? line.beaver : "…"}
            </li>
          );
        })}
      </ul>
      {rule && <p className="ss-rule">{rule}</p>}
      <p className="ss-how">{words.how}</p>
      <div className="ss-row">
        <button type="button" className="ss-btn" disabled={locked || lines.length === 0} onClick={() => setLines((old) => old.slice(0, -1))}>
          {ui["undo"]}
        </button>
        <button type="button" className="fg-go" disabled={locked} onClick={() => send(judgeSplit(whole, want, hidden, lines))}>
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
