import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { copiedFlag, judgeStamp, smallestPart } from "../../world-games/stamp.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { StampGame as StampData } from "./types.js";

const CSS = `
.fg--w-stamp .st-card{width:min(96vw,620px);padding:.6rem;border:4px solid var(--c1);border-radius:20px;background:#fff;display:flex;flex-direction:column;gap:.5rem;align-items:center;color:var(--ink)}
.fg--w-stamp .st-title{margin:0;font-weight:800}
.fg--w-stamp .st-flag{display:flex;flex-wrap:wrap;justify-content:center;padding:.2rem .6rem;border-bottom:5px solid var(--c2);border-radius:8px;font-size:1.7rem}
.fg--w-stamp .st-flag--gaps{column-gap:.9rem}
.fg--w-stamp .st-copy{display:flex;flex-direction:column;align-items:center;gap:.3rem;padding:.4rem;border:3px dashed var(--c1);border-radius:14px;text-align:center}
.fg--w-stamp .st-shapes{margin:0;font-size:1.6rem;letter-spacing:.2rem}
.fg--w-stamp .st-row{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:.5rem;margin:0;padding:0;list-style:none}
.fg--w-stamp .st-spot{min-width:52px;min-height:56px;display:grid;place-items:center;border:3px dashed var(--c2);border-radius:12px;font-size:2rem}
.fg--w-stamp .st-pad{min-width:68px;min-height:64px;display:grid;justify-items:center;padding:.2rem .5rem;border:4px solid var(--c1);border-radius:18px;background:#fff;color:var(--ink);font-size:2rem;font-weight:800;cursor:pointer;box-shadow:0 4px 0 rgba(0,0,0,.22)}
.fg--w-stamp .st-pad small{font-size:.85rem}
.fg--w-stamp .st-undo{min-height:48px;padding:.2rem .9rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
.fg--w-stamp button:disabled{opacity:.5;cursor:default}
.fg--w-stamp button:focus-visible{outline:4px solid var(--ink);outline-offset:2px}
`;

/** Festival Flag Stamp: carve a repeating part whose pattern no old flag has, and watch it print. */
export function StampGame({ scene, outcome, onAnswer }: SceneRendererProps<StampData>) {
  useGameStyles("w-stamp", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { flags, gaps, pictures, check, words, skin, ui } = scene;
  const [stamp, setStamp] = useState<string[]>([]);
  // Set when the child sends a copy of an old flag: which flag, and where to start reading their own.
  const [copy, setCopy] = useState<{ flag: number; start: number }>();
  const change = (next: string[]): void => {
    setStamp(next);
    setCopy(undefined);
  };
  const pictureOf =(id: string) => pictures.find((p) => p.id === id)!;
  const printed = stamp.length === 0 ? [] : Array.from({ length: Math.max(2, Math.ceil(6 / stamp.length)) }, () => stamp.map(pictureOf));
  const said = stamp.map((id) => pictureOf(id).name).join(", ");

  const flag = (label: string, parts: { emoji: string }[][]) => (
    <div className={gaps ? "st-flag st-flag--gaps" : "st-flag"} role="img" aria-label={label}>
      {parts.map((part, i) => (
        <span key={i} aria-hidden="true">
          {part.map((p) => p.emoji).join("")}
        </span>
      ))}
    </div>
  );

  const submit = (): void => {
    const answer = stamp.join(".");
    // Many stamps are right: a right one is sent as carved, a slip is sent as its name so the help line can explain it.
    const verdict = judgeStamp(check, answer);
    if (verdict === "same" || verdict === "join") setCopy(copiedFlag(check.wall, smallestPart(stamp)));
    send(verdict === "ok" ? answer : verdict);
  };

  /** The old flag's shape beside the child's own flag, read from the picture where the two go alike. */
  const comparison = ({ flag: index, start }: { flag: number; start: number }) => {
    const part = smallestPart(stamp);
    const shape = [...check.wall[index]!].map((c) => "ABC".indexOf(c));
    const twice = <T,>(items: T[]): T[] => [...items, ...items];
    const symbols = twice(shape.map((k) => ["●", "▲", "■"][k]!)).join("");
    const spoken = twice(shape.map((k) => [words.circle, words.triangle, words.square][k]!)).join(", ");
    const yours = twice([...part.slice(start), ...part.slice(0, start)].map(pictureOf));
    const shapes = (
      <p className="st-shapes" role="img" aria-label={spoken}>
        {symbols}
      </p>
    );
    return (
      <div className="st-copy" role="status">
        <p className="st-title">
          {words.copy} {index + 1}:
        </p>
        {flag(flags[index]!.flat().map((p) => p.name).join(", "), [flags[index]![0]!, flags[index]![0]!])}
        {shapes}
        <p className="st-title">{start === 0 ? words.yours : words.later}</p>
        {flag(yours.map((p) => p.name).join(", "), [yours])}
        {shapes}
      </div>
    );
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-stamp">
      <div className="st-card">
        <p className="st-title">{words.old}</p>
        {flags.map((parts, i) => (
          <div key={i}>{flag(`${words.flag} ${i + 1}: ${parts.flat().map((p) => p.name).join(", ")}`, parts)}</div>
        ))}
      </div>
      <div className="st-card">
        <p className="st-title">{words.carve}</p>
        <ol className="st-row" aria-label={words.carve}>
          {Array.from({ length: check.longest }, (_, i) => (
            <li key={i} className="st-spot" aria-label={stamp[i] === undefined ? words.empty : pictureOf(stamp[i]).name}>
              <span aria-hidden="true">{stamp[i] === undefined ? "" : pictureOf(stamp[i]).emoji}</span>
            </li>
          ))}
        </ol>
        <div className="st-row" role="group" aria-label={words.add}>
          {pictures.map((p) => (
            <button
              key={p.id}
              type="button"
              className="st-pad"
              disabled={locked || stamp.length >= check.longest}
              aria-label={p.name}
              onClick={() => {
                change([...stamp, p.id]);
                announce(p.name);
              }}
            >
              <span aria-hidden="true">{p.emoji}</span>
              <small aria-hidden="true">{p.name}</small>
            </button>
          ))}
          <button type="button" className="st-undo" disabled={locked || stamp.length === 0} onClick={() => change(stamp.slice(0, -1))}>
            {ui["undo"]}
          </button>
        </div>
        {stamp.length > 0 && (
          <>
            <p className="st-title">{words.mine}</p>
            {flag(`${words.mine} ${printed.flat().map((p) => p.name).join(", ")}`, printed)}
            <p className="st-title">
              {words.goes} {said}.
            </p>
          </>
        )}
        {copy !== undefined && comparison(copy)}
      </div>
      <button type="button" className="fg-go" disabled={locked || stamp.length === 0} onClick={submit}>
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
