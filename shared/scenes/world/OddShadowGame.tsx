import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import type { RopePiece } from "../../world-games/shaperopes.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { OddShadowGame as ShadowData } from "./types.js";

const CSS = `
.fg--w-oddshadow .os-cave{display:grid;gap:10px;width:min(94vw,380px);padding:14px 10px;border-radius:48px 48px 18px 18px;background:#5b4636}
.fg--w-oddshadow .os-wall{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;padding:8px;border-radius:18px;background:#e9d3a4;border:4px solid #e9d3a4}
.fg--w-oddshadow .os-wall[data-done="true"]{border-color:#2f8f4e}
.fg--w-oddshadow .os-shadow{position:relative;width:100%;aspect-ratio:1;min-height:64px;padding:2px;border:3px solid #b99a63;border-radius:16px;background:#fbefd0;cursor:pointer}
.fg--w-oddshadow .os-shadow:disabled{cursor:default}
.fg--w-oddshadow .os-shadow[data-state="found"]{border-color:var(--ink);background:#fff;box-shadow:0 0 0 4px var(--c2)}
.fg--w-oddshadow .os-shadow[data-state="slip"]{border:4px dashed #5b1a1a}
.fg--w-oddshadow .os-shadow[data-state="partner"]{border:4px dashed #5b1a1a}
.fg--w-oddshadow .os-shadow svg{display:block;width:100%;height:100%}
.fg--w-oddshadow .os-mark{position:absolute;right:-4px;top:-8px;font-size:22px}
.fg--w-oddshadow .os-say{margin:0;min-height:1.4em;font-weight:800;color:var(--ink);text-align:center}
`;

/** The dark tint of each shadow and the bright colour a found shape shows. */
const DARK = ["#1b355c", "#561d4e", "#174a2e", "#6e2a0c"];
const BRIGHT = ["#2f7fe0", "#c93fb0", "#22a55a", "#e8641c"];

function Shadow({ piece, lit }: { piece: RopePiece; lit: boolean }) {
  const colour = (lit ? BRIGHT : DARK)[piece.colour];
  const paint = { fill: colour, stroke: colour, strokeWidth: 2 };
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
 * Odd Shadow Out: on every cave wall tap the shadow with another shape, and its colour shows. A shadow that has a partner
 * ends the turn and both partners are marked; the answer is sent when every wall is done.
 */
export function OddShadowGame({ scene, outcome, onAnswer }: SceneRendererProps<ShadowData>) {
  useGameStyles("w-oddshadow", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { walls, words, skin, ui } = scene;
  /** Tapped shadow of each finished wall. */
  const [found, setFound] = useState<Record<number, number>>({});
  const [slip, setSlip] = useState<{ wall: number; index: number } | null>(null);
  const [say, setSay] = useState("");

  const tell = (text: string): void => {
    setSay(text);
    announce(text);
  };

  const tap = (wall: number, index: number): void => {
    if (locked || slip !== null || found[wall] !== undefined) return;
    const { shadows } = walls[wall]!;
    const tapped = shadows[index]!;
    if (shadows.some((s, i) => i !== index && s.kind === tapped.kind)) {
      setSlip({ wall, index });
      tell(words.partner);
      return send(`pair_${tapped.kind}`);
    }
    const next = { ...found, [wall]: index };
    setFound(next);
    tell(words.found);
    if (Object.keys(next).length === walls.length) send(walls.map((_, w) => `s${next[w]!}`).join("."));
  };

  const state = (wall: number, index: number): "found" | "slip" | "partner" | undefined => {
    if (found[wall] === index) return "found";
    if (slip?.wall !== wall) return undefined;
    if (slip.index === index) return "slip";
    const shadows = walls[wall]!.shadows;
    return shadows[index]!.kind === shadows[slip.index]!.kind ? "partner" : undefined;
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-oddshadow">
      <div className="os-cave">
        {walls.map(({ shadows }, wall) => (
          <div
            key={shadows[0]!.id}
            className="os-wall"
            role="group"
            aria-label={`${words.wall} ${wall + 1}`}
            data-done={found[wall] !== undefined}
          >
            {shadows.map((piece, index) => {
              const now = state(wall, index);
              return (
                <button
                  key={piece.id}
                  type="button"
                  className="os-shadow"
                  data-state={now}
                  disabled={locked || slip !== null || found[wall] !== undefined}
                  aria-label={`${words.wall} ${wall + 1}, ${words.shadow} ${index + 1}: ${words[`d.${piece.kind}`]}, ${words[`c.${piece.colour}`]}`}
                  onClick={() => tap(wall, index)}
                >
                  <Shadow piece={piece} lit={now === "found"} />
                  {now === "found" && (
                    <span className="os-mark" aria-hidden="true">
                      ✨
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <p className="os-say">{say}</p>
      {region}
    </GameShell>
  );
}
