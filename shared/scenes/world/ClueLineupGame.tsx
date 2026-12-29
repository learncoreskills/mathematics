import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { ClueLineupGame as ClueData, CluePiece } from "./types.js";

const CSS = `
.fg--w-clue .cl-cards{display:flex;flex-wrap:wrap;gap:.7rem;justify-content:center;margin:0;padding:0;list-style:none;width:min(94vw,560px)}
.fg--w-clue .cl-card{flex:1 1 220px;padding:.6rem .8rem;border-radius:16px;background:#fff;border:4px solid var(--c1);color:var(--ink);font-weight:800;font-size:1.05rem}
.fg--w-clue .cl-card p{margin:0}
.fg--w-clue .cl-pics{display:grid;gap:.35rem;margin-top:.5rem}
.fg--w-clue .cl-row{display:flex;align-items:center;gap:.4rem;font-size:1.6rem}
.fg--w-clue .cl-track{flex:1;display:block;border-left:4px solid var(--ink)}
.fg--w-clue .cl-bar{display:block;height:18px;border-radius:0 9px 9px 0}
.fg--w-clue .cl-line{display:grid;gap:.5rem;width:min(94vw,420px);padding:.6rem;border-radius:18px;background:color-mix(in srgb,var(--c1) 16%,white)}
.fg--w-clue .cl-sign{text-align:center;font-weight:900;color:var(--ink);text-transform:uppercase}
.fg--w-clue .cl-spot{min-height:58px;display:flex;align-items:center;gap:.6rem;padding:.3rem .8rem;border:3px dashed var(--c1);border-radius:14px;background:#fff;color:var(--ink);font-size:1.1rem;font-weight:800;cursor:pointer}
.fg--w-clue .cl-full{border-style:solid}
.fg--w-clue .cl-spot .cl-track{margin-left:.4rem}
.fg--w-clue .cl-cargo{display:flex;flex-wrap:wrap;gap:.8rem;justify-content:center}
.fg--w-clue .cl-crate{min-width:96px;min-height:80px;display:grid;place-items:center;padding:.4rem .7rem;border:4px solid var(--c1);border-radius:14px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer;box-shadow:0 5px 0 rgba(0,0,0,.2)}
.fg--w-clue .cl-crate:disabled{opacity:.35}
`;

const COLORS: Record<CluePiece["hue"], string> = {
  red: "#d62828",
  blue: "#1d6fd6",
  green: "#2e8b3e",
  yellow: "#f2b600",
  purple: "#7b3fb5",
};

/** A small drawing of the object in its own colour; every icon is the same length. */
function Icon({ piece }: { piece: CluePiece }) {
  const color = COLORS[piece.hue];
  return (
    <svg width="44" height="24" viewBox="0 0 44 24" aria-hidden="true" fill="none" stroke={color} strokeLinecap="round">
      {piece.kind === "ribbon" ? <path d="M4 12q9-12 18 0t18 0" strokeWidth="6" /> : null}
      {piece.kind === "rope" ? <path d="M4 12h36" strokeWidth="9" strokeDasharray="3 8" /> : null}
      {piece.kind === "rope" ? <path d="M4 12h36" strokeWidth="3" /> : null}
      {piece.kind === "stick" ? <path d="M5 17L39 7M26 11l5-7" strokeWidth="5" /> : null}
    </svg>
  );
}

function Bar({ piece }: { piece: CluePiece }) {
  return (
    <span className="cl-track" aria-hidden="true">
      <span className="cl-bar" style={{ width: `${piece.size}%`, background: COLORS[piece.hue] }} />
    </span>
  );
}

/** Clue Lineup: read the clue cards and put the three pieces of cargo in order of length. */
export function ClueLineupGame({ scene, outcome, onAnswer }: SceneRendererProps<ClueData>) {
  useGameStyles("w-clue", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [line, setLine] = useState<(CluePiece | null)[]>([null, null, null]);
  const { items, cards, signs, words, skin, ui } = scene;
  const full = line.every((p) => p !== null);

  const place = (piece: CluePiece): void => {
    const at = line.indexOf(null);
    if (at < 0) return;
    setLine(line.map((p, i) => (i === at ? piece : p)));
    announce(`${words.spot} ${at + 1}: ${piece.name}`);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-clue">
      <ul className="cl-cards" aria-label={words.cards}>
        {cards.map((c) => (
          <li key={c.id} className="cl-card">
            <p>{c.text}</p>
            {c.pictures.length > 0 ? (
              <div className="cl-pics" aria-hidden="true">
                {c.pictures.map((p) => (
                  <div key={p.id} className="cl-row">
                    <Icon piece={p} />
                    <Bar piece={p} />
                  </div>
                ))}
              </div>
            ) : null}
          </li>
        ))}
      </ul>
      <div className="cl-line" role="group" aria-label={words.line}>
        <div className="cl-sign">{signs[0]}</div>
        {line.map((p, i) => (
          <button
            key={i}
            type="button"
            className={`cl-spot${p === null ? "" : " cl-full"}`}
            disabled={locked || p === null}
            aria-label={p === null ? `${words.spot} ${i + 1}` : `${words.spot} ${i + 1}: ${p.name}`}
            onClick={() => setLine(line.map((q, j) => (j === i ? null : q)))}
          >
            <span aria-hidden="true">{i + 1}</span>
            {p === null ? null : (
              <>
                <Icon piece={p} />
                <span aria-hidden="true">{p.name}</span>
                {outcome === "correct" ? <Bar piece={p} /> : null}
              </>
            )}
          </button>
        ))}
        <div className="cl-sign">{signs[1]}</div>
      </div>
      <div className="cl-cargo" role="group" aria-label={words.cargo}>
        {items.map((p) => (
          <button key={p.id} type="button" className="cl-crate" disabled={locked || line.some((q) => q?.id === p.id)} aria-label={p.name} onClick={() => place(p)}>
            <Icon piece={p} />
            <span aria-hidden="true">{p.name}</span>
          </button>
        ))}
      </div>
      <button type="button" className="fg-go" disabled={locked || !full} onClick={() => send(line.map((p) => p?.id ?? "").join(","))}>
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
