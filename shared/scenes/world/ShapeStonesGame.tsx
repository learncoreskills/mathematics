import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import type { RopePiece } from "../../world-games/shaperopes.js";
import { touches, type Stone } from "../../world-games/shapestones.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { ShapeStonesGame as StonesData } from "./types.js";

const CSS = `
.fg--w-shapestones .ss-how{margin:0;font-weight:800;color:var(--ink);text-align:center}
.fg--w-shapestones .ss-sign{display:flex;align-items:center;gap:8px;padding:4px 14px;border:4px solid #8a5a2b;border-radius:14px;background:#fff;font-weight:900;color:var(--ink)}
.fg--w-shapestones .ss-sign svg{width:72px;height:72px}
.fg--w-shapestones .ss-scene{width:min(94vw,360px);border-radius:20px;overflow:hidden;background:#bfe4f5}
.fg--w-shapestones .ss-bank{display:flex;justify-content:center;align-items:center;gap:8px;min-height:44px;background:#8cc66d;font-weight:900;color:#17351a}
.fg--w-shapestones .ss-river{display:grid;gap:6px;justify-items:center;padding:8px 4px}
.fg--w-shapestones .ss-stone{position:relative;width:100%;max-width:74px;height:64px;padding:2px;border:3px solid #8d8778;border-radius:44% 52% 46% 55%;background:#f1ede2;cursor:pointer}
.fg--w-shapestones .ss-stone[data-reach="true"]{border:3px dashed var(--ink)}
.fg--w-shapestones .ss-stone[aria-current="step"]{border:4px solid var(--ink);box-shadow:0 0 0 4px var(--c2)}
.fg--w-shapestones .ss-stone[data-sunk="true"]{background:#7fbfdd}
.fg--w-shapestones .ss-stone svg{display:block;width:100%;height:100%}
.fg--w-shapestones .ss-frog{position:absolute;right:-6px;top:-10px;font-size:26px}
.fg--w-shapestones .ss-say{margin:0;min-height:1.4em;font-weight:800;color:var(--ink);text-align:center}
`;

const COLOURS = ["#c2303a", "#1f62b0", "#a35b00", "#1f7a45", "#6f36a8"];

function Shape({ piece }: { piece: Omit<RopePiece, "id"> }) {
  const paint = { fill: COLOURS[piece.colour], stroke: COLOURS[piece.colour], strokeWidth: 2 };
  return (
    <svg viewBox="-50 -50 100 100" aria-hidden="true">
      <g transform={`scale(${piece.scale}) rotate(${piece.angle})`}>
        {piece.points.length === 0 ? (
          <ellipse rx={piece.rx} ry={piece.ry} {...paint} />
        ) : (
          <polygon points={piece.points.map((p) => p.join(",")).join(" ")} {...paint} />
        )}
      </g>
    </svg>
  );
}

/**
 * Stepping Stone Trail: hop the frog from stone to touching stone over the river. A stone with another shape sinks and
 * ends the turn; reaching the last row crosses the river.
 */
export function ShapeStonesGame({ scene, outcome, onAnswer }: SceneRendererProps<StonesData>) {
  useGameStyles("w-shapestones", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { sign, stones, cols, rows, words, skin, ui } = scene;
  const [at, setAt] = useState<Stone | null>(null);
  const [sunk, setSunk] = useState<string | null>(null);
  const [say, setSay] = useState("");
  const [over, setOver] = useState(false);

  const reach = (s: Stone): boolean => (at === null ? s.row === 0 : touches(at, s));
  const tell = (text: string): void => {
    setSay(text);
    announce(text);
  };

  const hop = (stone: Stone): void => {
    if (locked || over || stone.id === at?.id) return;
    if (!reach(stone)) return tell(words.far);
    if (stone.kind !== sign.kind) {
      setSunk(stone.id);
      setOver(true);
      tell(words.splash);
      return send(stone.colour === sign.colour ? "colour" : "shape");
    }
    setAt(stone);
    if (stone.row === rows - 1) {
      setOver(true);
      tell(words.home);
      return send("across");
    }
    tell(words.here);
  };

  const name = (s: Stone): string =>
    `${words.stone}, ${words.row} ${s.row + 1}, ${words.place} ${s.col + 1}: ${words[`d.${s.kind}`]}, ${words[`c.${s.colour}`]}`;
  const frog = (
    <span className="ss-frog" aria-hidden="true">
      🐸
    </span>
  );
  // The far bank is at the top, so the last row is drawn first.
  const drawn = [...stones].sort((a, b) => b.row - a.row || a.col - b.col);

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-shapestones">
      <p className="ss-how">{words.how}</p>
      <div className="ss-sign" role="img" aria-label={`${words.sign}: ${words[`d.${sign.kind}`]}, ${words[`c.${sign.colour}`]}`}>
        <span aria-hidden="true">🪧 {words.sign}</span>
        <Shape piece={sign} />
      </div>
      <div className="ss-scene">
        <div className="ss-bank">🏁 {words.bank}</div>
        <div className="ss-river" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
          {drawn.map((stone) => (
            <button
              key={stone.id}
              type="button"
              className="ss-stone"
              disabled={locked || over}
              data-reach={!over && reach(stone)}
              data-sunk={sunk === stone.id}
              aria-current={at?.id === stone.id ? "step" : undefined}
              aria-label={name(stone)}
              onClick={() => hop(stone)}
            >
              <Shape piece={stone} />
              {at?.id === stone.id && frog}
              {sunk === stone.id && (
                <span className="ss-frog" aria-hidden="true">
                  💦
                </span>
              )}
            </button>
          ))}
        </div>
        <div className="ss-bank">{at === null && sunk === null ? <span aria-hidden="true">🐸</span> : null}</div>
      </div>
      <p className="ss-say">{say}</p>
      {region}
    </GameShell>
  );
}
