import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { SpellShapeGame as SpellShapeData } from "./types.js";

const CSS = `
.fg--w-spellshape .sp-shape{width:min(56vw,220px);height:auto;fill:var(--c2);stroke:var(--c1);stroke-width:6;stroke-linejoin:round}
.fg--w-spellshape .sp-sign{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:.25rem;min-height:66px;width:min(94vw,520px);margin:0;padding:.5rem;list-style:none;border-radius:16px;border:4px solid var(--c1);background:#fff}
.fg--w-spellshape .sp-box{min-width:34px;min-height:48px;display:grid;place-items:center;padding:0 .3rem;border-radius:10px;background:color-mix(in srgb,var(--c2) 45%,white);font-size:1.7rem;font-weight:800;color:var(--ink)}
.fg--w-spellshape .sp-hole{background:#fff;border:3px dashed var(--c1)}
.fg--w-spellshape .sp-tiles{display:flex;flex-wrap:wrap;gap:.5rem;justify-content:center;max-width:520px}
.fg--w-spellshape .sp-tile{min-width:52px;min-height:56px;padding:0 .7rem;border-radius:12px;border:3px solid var(--c1);background:#fff;color:var(--ink);font-size:1.6rem;font-weight:800;cursor:pointer;box-shadow:0 5px 0 rgba(0,0,0,.2)}
.fg--w-spellshape .sp-tile:disabled{opacity:.25;box-shadow:none}
.fg--w-spellshape .sp-actions{display:flex;gap:.8rem;flex-wrap:wrap;justify-content:center}
.fg--w-spellshape .sp-undo{min-height:48px;padding:.3rem 1.2rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
`;

/** Spell the shape: tap the tiles in order to write the name of the shape on the sign. */
export function SpellShapeGame({ scene, outcome, onAnswer }: SceneRendererProps<SpellShapeData>) {
  useGameStyles("w-spellshape", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [used, setUsed] = useState<number[]>([]);
  const { points, names, words, skin, ui } = scene;
  const lang = scene.lang === "fr" ? "fr" : "en";
  const tiles = scene.tiles[lang];
  const boxes = scene.boxes[lang];
  const placed = used.map((i) => tiles[i] ?? "");
  const holes = Array.from({ length: Math.max(0, boxes - used.length) }, (_, i) => i);
  const full = boxes > 0 && used.length >= boxes;
  const ready = boxes > 0 ? full : used.length > 0;

  const write = (): void => {
    const word = placed.join("");
    send(names.find((n) => n.word === word)?.id ?? "spelling");
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-spellshape">
      <svg className="sp-shape" viewBox="0 0 200 200" role="img" aria-label={words.shape}>
        {points === "" ? <circle cx="100" cy="100" r="80" /> : <polygon points={points} />}
      </svg>
      <ol className="sp-sign" aria-label={words.sign}>
        {placed.map((t, i) => (
          <li key={`p${i}`} className="sp-box">
            {t}
          </li>
        ))}
        {holes.map((i) => (
          <li key={`h${i}`} className="sp-box sp-hole" aria-label={words.empty} />
        ))}
      </ol>
      <div className="sp-tiles" role="group" aria-label={words.tiles}>
        {tiles.map((t, i) => (
          <button
            key={i}
            type="button"
            className="sp-tile"
            disabled={locked || full || used.includes(i)}
            aria-label={`${words.tile} ${i + 1}: ${t}`}
            onClick={() => {
              setUsed([...used, i]);
              announce([...placed, t].join(""));
            }}
          >
            {t}
          </button>
        ))}
      </div>
      <div className="sp-actions">
        <button type="button" className="sp-undo" disabled={locked || used.length === 0} onClick={() => setUsed(used.slice(0, -1))}>
          {ui["undo"]}
        </button>
        <button type="button" className="fg-go" disabled={locked || !ready} onClick={write}>
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
