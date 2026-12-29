import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { pieceSize, type SignPiece } from "../../../fractopia-games/signWrite.js";
import { GameShell, useGameStyles, useSubmit } from "./GameShell.js";
import type { SignWriteGame as Data } from "./types.js";

const CSS = `
.fg--sign-write .sw-pic{width:min(60vw,210px);height:auto;filter:drop-shadow(0 6px 0 rgba(0,0,0,.14))}
.fg--sign-write .sw-part{fill:#fff1d6;stroke:#3a2e57;stroke-width:2.5;stroke-linejoin:round}
.fg--sign-write .sw-part[data-on]{fill:var(--c1)}
.fg--sign-write .sw-sign{display:flex;flex-direction:column;align-items:center;gap:.35rem;padding:.6rem 1rem;border:4px solid #7b4a2d;border-radius:18px;background:#fbe8c6}
.fg--sign-write .sw-sign i{display:block;width:110px;height:6px;border-radius:3px;background:var(--ink)}
.fg--sign-write .sw-box{min-width:88px;min-height:60px;border:3px dashed var(--ink);border-radius:14px;background:#fff;color:var(--ink);font:inherit;font-size:2rem;font-weight:900;cursor:pointer}
.fg--sign-write .sw-box[aria-pressed="true"]{border-style:solid;box-shadow:0 0 0 5px var(--c1)}
.fg--sign-write .sw-cap{font-size:.9rem;font-weight:800;color:var(--ink)}
.fg--sign-write .sw-row{display:flex;flex-wrap:wrap;gap:.6rem;justify-content:center}
.fg--sign-write .sw-tile,.fg--sign-write .sw-word{min-width:52px;min-height:52px;border:3px solid var(--ink);border-radius:12px;background:#fff;color:var(--ink);font:inherit;font-size:1.4rem;font-weight:800;cursor:pointer;box-shadow:0 4px 0 rgba(0,0,0,.18)}
.fg--sign-write .sw-word{padding:0 .9rem;font-size:1.1rem}
.fg--sign-write .sw-word[aria-pressed="true"]{background:var(--c2);box-shadow:0 0 0 4px var(--c1)}
.fg--sign-write button:disabled{cursor:default}
`;

/** A point on the circle, `turn` of the way round from the top. */
const at = (turn: number): string => `${(50 + 46 * Math.sin(turn * 2 * Math.PI)).toFixed(2)} ${(50 - 46 * Math.cos(turn * 2 * Math.PI)).toFixed(2)}`;

const path = ({ pts, arc }: SignPiece): string => {
  if (arc !== undefined) return `M50 50 L${at(arc[0])} A46 46 0 ${arc[1] - arc[0] > 0.5 ? 1 : 0} 1 ${at(arc[1])} Z`;
  return `M${(pts ?? []).map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join(" L")} Z`;
};

/** Write the Sign: put digit tiles above and below the line for the coloured piece, pick how to say it, hang it up. */
export function SignWriteGame({ scene, outcome, onAnswer }: SceneRendererProps<Data>) {
  useGameStyles("sign-write", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { skin, ui, pieces, on, digits, captions } = scene;
  const [boxes, setBoxes] = useState<[number | null, number | null]>([null, null]);
  const [active, setActive] = useState<0 | 1>(0);
  const [word, setWord] = useState<number | null>(null);

  const names = [ui["swTop"] ?? "", ui["swBottom"] ?? ""];
  const sizes = pieces.map(pieceSize);
  const whole = sizes.reduce((a, b) => a + b, 0);
  const even = sizes.every((s) => Math.abs(s - sizes[0]!) < 0.01);
  // Uneven pieces are told by their sizes, as the eye sees them: how many fit in the whole is left to the child.
  const twelfths = sizes.map((s) => Math.round((12 * s) / whole));
  const describe = (ui[even ? "swEven" : "swUneven"] ?? "")
    .replace("#p", String(pieces.length))
    .replace("#c", String(twelfths[on]))
    .replace("#o", twelfths.filter((_, i) => i !== on).join(", "));

  const place = (n: number): void => {
    const next: [number | null, number | null] = active === 0 ? [n, boxes[1]] : [boxes[0], n];
    setBoxes(next);
    announce(`${names[active]}: ${n}`);
    if (next[1 - active] === null) setActive(active === 0 ? 1 : 0);
  };

  const hang = (): void => {
    const [top, bottom] = boxes;
    if (top === null || bottom === null || word === null) return;
    // A right sign read with the wrong words is its own slip.
    send(top === 1 && bottom === Math.round(whole / sizes[on]!) && word !== bottom ? "bad-words" : `${top}/${bottom}`);
  };

  const box = (i: 0 | 1) => (
    <>
      {captions && (
        <span className="sw-cap" aria-hidden="true">
          {ui[i === 0 ? "swColoured" : "swAll"]}
        </span>
      )}
      <button
        type="button"
        className="sw-box"
        aria-label={`${names[i]}: ${boxes[i] ?? ui["swEmpty"]}${captions ? `, ${ui[i === 0 ? "swColoured" : "swAll"]}` : ""}`}
        aria-pressed={active === i}
        disabled={locked}
        onClick={() => setActive(i)}
      >
        {boxes[i] ?? "?"}
      </button>
    </>
  );

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="sign-write">
      <svg className="sw-pic" viewBox="0 0 100 100" role="img" aria-label={describe}>
        {pieces.map((p, i) => (
          <path key={i} className="sw-part" data-on={i === on ? true : undefined} d={path(p)} />
        ))}
      </svg>
      <div className="sw-sign" role="group" aria-label={ui["swSign"]}>
        {box(0)}
        <i aria-hidden="true" />
        {box(1)}
      </div>
      <div className="sw-row" role="group" aria-label={ui["swTiles"]}>
        {digits.map((n) => (
          <button key={n} type="button" className="sw-tile" aria-label={`${ui["swTile"]} ${n}`} disabled={locked} onClick={() => place(n)}>
            {n}
          </button>
        ))}
      </div>
      <div className="sw-row" role="group" aria-label={ui["swSay"]}>
        {[2, 3, 4].map((n) => (
          <button key={n} type="button" className="sw-word" aria-pressed={word === n} disabled={locked} onClick={() => setWord(n)}>
            {ui[`swW${n}`]}
          </button>
        ))}
      </div>
      <button type="button" className="fg-go" disabled={locked || boxes[0] === null || boxes[1] === null || word === null} onClick={hang}>
        {ui["swHang"]}
      </button>
      {region}
    </GameShell>
  );
}
