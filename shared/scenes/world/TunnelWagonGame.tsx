import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { TunnelColour } from "../../world-games/tunnelwagon.js";
import type { TunnelWagonGame as TunnelData } from "./types.js";

const CSS = `
.fg--w-tunnel .tw-track{display:flex;flex-wrap:wrap;justify-content:center;align-items:flex-end;gap:.6rem .3rem;width:min(96vw,620px);padding:.7rem .4rem;margin:0;list-style:none;border-radius:20px;background:#fff;border:4px solid var(--c1)}
.fg--w-tunnel .tw-item{display:grid;justify-items:center;align-content:end;gap:.1rem;min-width:48px;padding-bottom:5px;background:linear-gradient(#555,#555) bottom/100% 4px no-repeat;color:#1b1b1b;font-weight:800;font-size:.85rem}
.fg--w-tunnel .tw-in{background:linear-gradient(#bbb,#bbb) bottom/100% 4px no-repeat,#3b3440;color:#fff;border-radius:8px 8px 0 0;padding-top:.3rem}
.fg--w-tunnel .tw-mouth{font-size:2.4rem;line-height:1.2}
.fg--w-tunnel .tw-car{display:grid;place-items:center;width:44px;height:40px;border-radius:10px 10px 4px 4px;border:3px solid #1b1b1b;font-size:1.3rem;line-height:1;color:#1b1b1b}
.fg--w-tunnel .tw-dark{background:#6d6475;border-style:dashed;border-color:#fff}
.fg--w-tunnel .tw-spot{width:52px;height:52px;padding:0;border-radius:12px;border:4px dashed var(--c2);background:#fff;cursor:pointer;display:grid;place-items:center}
.fg--w-tunnel .tw-spot[aria-pressed="true"]{border-style:solid;box-shadow:0 0 0 4px #fff}
.fg--w-tunnel .tw-spot:disabled{cursor:default}
.fg--w-tunnel .tw-out{animation:fg-pop .4s ease}
.fg--w-tunnel .tw-paints{display:flex;flex-wrap:wrap;justify-content:center;gap:.7rem}
.fg--w-tunnel .tw-paint{display:grid;justify-items:center;gap:.2rem;min-width:76px;min-height:64px;padding:.4rem;border:3px solid var(--c1);border-radius:14px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer;box-shadow:0 5px 0 rgba(0,0,0,.2)}
.fg--w-tunnel .tw-paint:disabled{opacity:.5;cursor:default}
.fg--w-tunnel .tw-actions{display:flex;gap:.8rem;flex-wrap:wrap;justify-content:center}
.fg--w-tunnel .tw-undo{min-height:48px;padding:.3rem 1.2rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
`;

// Each colour has its own mark too, so the pattern can be read without seeing colour.
const LOOK: Record<TunnelColour, { fill: string; mark: string }> = {
  red: { fill: "#ff8a80", mark: "●" },
  blue: { fill: "#8ec5ff", mark: "■" },
  yellow: { fill: "#ffe14d", mark: "▲" },
};

function Wagon({ colour }: { colour: TunnelColour }) {
  return (
    <span className="tw-car" style={{ background: LOOK[colour].fill }} aria-hidden="true">
      {LOOK[colour].mark}
    </span>
  );
}

/** Tunnel Wagon: paint the numbered wagons that are still in the tunnel, then bring the train out. */
export function TunnelWagonGame({ scene, outcome, onAnswer }: SceneRendererProps<TunnelData>) {
  useGameStyles("w-tunnel", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { shown, targets, between, captions, reveal, paints, words, skin, ui } = scene;
  const [painted, setPainted] = useState<(TunnelColour | "")[]>(() => targets.map(() => ""));
  const [chosen, setChosen] = useState(0);
  const [history, setHistory] = useState<{ painted: (TunnelColour | "")[]; chosen: number }[]>([]);
  const name = (c: TunnelColour): string => paints.find((p) => p.id === c)!.name;
  const last = targets[targets.length - 1]!;
  const inside = Array.from({ length: last - shown.length }, (_, i) => shown.length + 1 + i).filter((n) => between || targets.includes(n));
  const paint = (colour: TunnelColour): void => {
    setHistory([...history, { painted, chosen }]);
    const next = painted.map((c, i) => (i === chosen ? colour : c));
    setPainted(next);
    announce(`${words.wagon} ${targets[chosen]}: ${name(colour)}`);
    const empty = next.indexOf("");
    if (empty >= 0) setChosen(empty);
  };
  const undo = (): void => {
    const back = history[history.length - 1]!;
    setPainted(back.painted);
    setChosen(back.chosen);
    setHistory(history.slice(0, -1));
  };
  const out = outcome !== "pending";
  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-tunnel">
      <ol className="tw-track" aria-label={words.track}>
        <li className="tw-item tw-mouth" aria-label={words.engine}>
          🚂
        </li>
        {shown.map((colour, i) => (
          <li key={i} className="tw-item" aria-label={`${words.wagon} ${i + 1}: ${name(colour)}`}>
            <Wagon colour={colour} />
            <span aria-hidden="true">{i + 1}</span>
            {captions && <span aria-hidden="true">{name(colour)}</span>}
          </li>
        ))}
        <li className="tw-item tw-mouth" aria-label={words.tunnel}>
          🚇
        </li>
        {inside.map((n) => {
          const spot = targets.indexOf(n);
          const real = reveal[n - shown.length - 1]!;
          if (spot < 0)
            return (
              <li key={n} className={`tw-item tw-in${out ? " tw-out" : ""}`} aria-label={`${words.wagon} ${n}: ${out ? name(real) : words.hidden}`}>
                {out ? <Wagon colour={real} /> : <span className="tw-car tw-dark" />}
                <span aria-hidden="true">{n}</span>
              </li>
            );
          const colour = painted[spot]!;
          const label = `${words.wagon} ${n}: ${colour === "" ? words.empty : name(colour)}`;
          return (
            <li key={n} className="tw-item tw-in">
              <button
                type="button"
                className="tw-spot"
                disabled={locked}
                aria-pressed={chosen === spot}
                aria-label={label}
                onClick={() => setChosen(spot)}
              >
                {colour === "" ? <span aria-hidden="true">🖌️</span> : <Wagon colour={colour} />}
              </button>
              <span aria-hidden="true">{n}</span>
              {out && (
                <span className="tw-out" role="img" aria-label={name(real)}>
                  <Wagon colour={real} />
                </span>
              )}
            </li>
          );
        })}
      </ol>
      <div className="tw-paints" role="group" aria-label={words.paints}>
        {paints.map((p) => (
          <button key={p.id} type="button" className="tw-paint" disabled={locked} aria-label={p.name} onClick={() => paint(p.id)}>
            <Wagon colour={p.id} />
            <span aria-hidden="true">{p.name}</span>
          </button>
        ))}
      </div>
      <div className="tw-actions">
        <button type="button" className="tw-undo" disabled={locked || history.length === 0} onClick={undo}>
          {ui["undo"]}
        </button>
        <button type="button" className="fg-go" disabled={locked || painted.includes("")} onClick={() => send(painted.join(","))}>
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
