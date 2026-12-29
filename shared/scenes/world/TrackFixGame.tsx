import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { HOLE, judgeTrack } from "../../world-games/trackfix.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { TrackFixGame as TrackFixData } from "./types.js";

const CSS = `
.fg--w-trackfix .tf-creek{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:6px;width:min(94vw,520px);padding:.8rem .4rem;border-radius:22px;background:#cfeefc;border:4px solid var(--c1)}
.fg--w-trackfix .tf-end{font-size:2rem;line-height:1}
.fg--w-trackfix .tf-tile{display:grid;place-items:center;align-content:center;gap:4px;width:54px;height:76px;box-sizing:border-box;padding:0;border-radius:12px;border:3px solid #8a5a2b;background:#f6dfb3;color:var(--ink);font-size:1.7rem;font-weight:900;line-height:1;box-shadow:0 4px 0 rgba(0,0,0,.2)}
.fg--w-trackfix button.tf-tile{cursor:pointer}
.fg--w-trackfix .tf-hole{border:3px dashed #2d6f95;background:#8fd0ee;box-shadow:none}
.fg--w-trackfix .tf-on{outline:5px solid var(--c2);transform:translateY(-8px)}
.fg--w-trackfix .tf-dots{display:grid;grid-template-columns:repeat(5,6px);grid-auto-rows:6px;gap:2px;min-height:14px}
.fg--w-trackfix .tf-dot{border-radius:50%;background:var(--ink)}
.fg--w-trackfix .tf-say{margin:0;color:var(--ink);font-weight:800;text-align:center}
.fg--w-trackfix .tf-pad{display:grid;grid-template-columns:repeat(6,52px);justify-content:center;gap:.4rem}
.fg--w-trackfix .tf-num{min-height:52px;border-radius:12px;border:3px solid var(--c1);background:#fff;color:var(--ink);font-size:1.3rem;font-weight:900;cursor:pointer}
.fg--w-trackfix .tf-num[aria-pressed="true"]{background:#fff7c2;outline:4px solid var(--c2)}
`;

/** Track Repair: tap two tiles to swap them until the track counts up, then give the lost tile's number. */
export function TrackFixGame({ scene, outcome, onAnswer }: SceneRendererProps<TrackFixData>) {
  useGameStyles("w-trackfix", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { dots, max, words, skin, ui } = scene;
  const [tiles, setTiles] = useState<number[]>(() => [...scene.tiles]);
  const [picked, setPicked] = useState<number | null>(null);
  const [given, setGiven] = useState<number | null>(null);

  const tap = (n: number) => {
    if (picked === null || picked === n) {
      setPicked(picked === n ? null : n);
      if (picked !== n) announce(`${words.picked} ${String(n)}`);
      return;
    }
    setTiles((old) => old.map((t) => (t === n ? picked : t === picked ? n : t)));
    setPicked(null);
    announce(`${words.swapped} ${String(picked)}, ${String(n)}`);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-trackfix">
      <div className="tf-creek" role="group" aria-label={words.track}>
        <span className="tf-end" aria-hidden="true">
          🐸
        </span>
        {tiles.map((n, i) =>
          n === HOLE ? (
            <span key={i} className="tf-tile tf-hole" role="img" aria-label={given === null ? words.hole : `${words.hole}: ${String(given)}`}>
              {given ?? "?"}
            </span>
          ) : (
            <button
              key={i}
              type="button"
              className={`tf-tile${picked === n ? " tf-on" : ""}`}
              aria-label={`${words.tile} ${String(n)}`}
              aria-pressed={picked === n}
              disabled={locked}
              onClick={() => tap(n)}
            >
              {n}
              {dots && (
                <span className="tf-dots" aria-hidden="true">
                  {Array.from({ length: n }, (_, k) => (
                    <span key={k} className="tf-dot" />
                  ))}
                </span>
              )}
            </button>
          ),
        )}
        <span className="tf-end" aria-hidden="true">
          🚩
        </span>
      </div>
      <p className="tf-say">{words.pad}</p>
      <div className="tf-pad" role="group" aria-label={words.pad}>
        {Array.from({ length: max + 1 }, (_, n) => (
          <button
            key={n}
            type="button"
            className="tf-num"
            aria-label={`${words.number} ${String(n)}`}
            aria-pressed={given === n}
            disabled={locked}
            onClick={() => {
              setGiven(n);
              announce(`${words.hole}: ${String(n)}`);
            }}
          >
            {n}
          </button>
        ))}
      </div>
      <button type="button" className="fg-go" disabled={locked || given === null} onClick={() => send(judgeTrack(tiles, given!))}>
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
