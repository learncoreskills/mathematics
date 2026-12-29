import { useState } from "react";
import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import { BALANCE_WORDS } from "../../world-games/balancesay.js";
import type { BalanceSayGame as BalanceData } from "./types.js";

const CSS = `
.fg--w-balancesay .bs-view{box-sizing:border-box;width:100%;max-width:440px;padding:.5rem;border-radius:18px;border:4px solid var(--c1);background:#e3f2fd;align-self:center}
.fg--w-balancesay .bs-view svg{display:block;width:100%;height:auto}
.fg--w-balancesay .bs-line,.fg--w-balancesay .bs-tray{display:flex;flex-wrap:wrap;gap:.4rem;justify-content:center;align-items:center;align-self:center}
.fg--w-balancesay .bs-card,.fg--w-balancesay .bs-gap{box-sizing:border-box;min-width:52px;min-height:52px;padding:0 .7rem;border-radius:12px;font-size:1.05rem;font-weight:900;color:var(--ink);display:inline-flex;align-items:center;justify-content:center;gap:.35rem}
.fg--w-balancesay .bs-card{border:4px solid var(--c1);background:#fff;cursor:grab}
.fg--w-balancesay .bs-card:disabled{opacity:.45;cursor:default}
.fg--w-balancesay .bs-card.bs-placed:disabled{opacity:1}
.fg--w-balancesay .bs-gap{min-width:6rem;border:3px dashed var(--ink);background:#fff8}
.fg--w-balancesay .bs-dot{font-size:1.4rem;font-weight:900;color:var(--ink)}
`;

const FONT = { small: 30, mid: 44, big: 62 } as const;

/** One sentence: subject, comparing words, other thing. */
type Row = [string | null, string | null, string | null];
const isWord = (card: string) => (BALANCE_WORDS as readonly string[]).includes(card);

/** Finish the Sentence: read a balance, then put word cards into the sentence it shows. Answer: `apple.h.pear`. */
export function BalanceSayGame({ scene, outcome, onAnswer }: SceneRendererProps<BalanceData>) {
  useGameStyles("w-balancesay", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { things, tilt, rows, phrases, words, skin, ui } = scene;
  const pinned = scene.pinned ?? null;
  const [lines, setLines] = useState<Row[]>(() => Array.from({ length: rows }, (): Row => [pinned, null, null]));
  const word = (key: string) => words[key] ?? "";
  const nameOf = (card: string) => (isWord(card) ? (phrases[card] ?? "") : (things.find((t) => t.id === card)?.name ?? ""));

  /** Whether `card` may lie in slot `s` of `row`: the right kind, and a thing is not compared with itself. */
  const fits = (row: Row, s: number, card: string) => (s === 1) === isWord(card) && (s === 1 || row[2 - s] !== card);

  const place = (card: string, r: number, s: number) => {
    setLines((old) => old.map((row, i) => (i === r ? (row.map((c, j) => (j === s ? card : c)) as Row) : row)));
    announce(nameOf(card));
  };
  const tap = (card: string) => {
    for (const [r, row] of lines.entries()) {
      const s = row.findIndex((c, j) => c === null && fits(row, j, card));
      if (s >= 0) {
        place(card, r, s);
        return;
      }
    }
  };
  const room = (card: string) => lines.some((row) => row.some((c, j) => c === null && fits(row, j, card)));
  const takeBack = (r: number, s: number) => {
    setLines((old) => old.map((row, i) => (i === r ? (row.map((c, j) => (j === s ? null : c)) as Row) : row)));
    announce(ui["undo"] ?? "");
  };
  const full = lines.every((row) => row.every((c) => c !== null));

  // The beam turns about its middle; a heavier pan hangs lower.
  const drop = tilt === "level" ? 0 : tilt === "left" ? 34 : -34;
  const pans = [
    { x: 80, y: 66 + drop },
    { x: 320, y: 66 - drop },
  ];
  const height = (i: number) => (tilt === "level" ? word("same") : (tilt === "left") === (i === 0) ? word("down") : word("up"));
  const alt = `${word("scale")} ${things.map((t, i) => `${word(i === 0 ? "left" : "right")}: ${t.name}, ${height(i)}.`).join(" ")}`;

  const card = (id: string) => (
    <button
      key={id}
      type="button"
      className="bs-card"
      aria-label={nameOf(id)}
      disabled={locked || !room(id)}
      draggable={!locked}
      onDragStart={(e) => e.dataTransfer.setData("text/plain", id)}
      onClick={() => tap(id)}
    >
      {!isWord(id) && <span aria-hidden="true">{things.find((t) => t.id === id)?.emoji}</span>}
      <span>{nameOf(id)}</span>
    </button>
  );

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-balancesay">
      <div className="bs-view">
        <svg role="img" aria-label={alt} viewBox="0 0 400 220">
          <path d="M200 66L170 206h60z" fill="#8d6e63" stroke="#3e2723" strokeWidth="3" />
          <rect x="120" y="204" width="160" height="12" rx="5" fill="#3e2723" />
          <line x1={pans[0]!.x} y1={pans[0]!.y} x2={pans[1]!.x} y2={pans[1]!.y} stroke="#3e2723" strokeWidth="9" strokeLinecap="round" />
          <circle cx="200" cy="66" r="9" fill="#ffca28" stroke="#3e2723" strokeWidth="3" />
          {things.map((t, i) => {
            const { x, y } = pans[i]!;
            return (
              <g key={t.id}>
                <path d={`M${String(x)} ${String(y)}l-46 70M${String(x)} ${String(y)}l46 70`} stroke="#546e7a" strokeWidth="2" fill="none" />
                <path d={`M${String(x - 56)} ${String(y + 70)}h112q-10 20-56 20t-56-20z`} fill="#b0bec5" stroke="#37474f" strokeWidth="3" />
                <text x={x} y={y + 66} textAnchor="middle" fontSize={FONT[t.size]}>
                  {t.emoji}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      {lines.map((row, r) => (
        <div className="bs-line" key={r} role="group" aria-label={word(r === 0 ? "first" : "second")}>
          {row.map((id, s) => {
            const n = r * 3 + s + 1;
            const fixed = s === 0 && pinned !== null;
            // The first card of a sentence is written with its capital letter.
            const shown = id === null ? "" : s === 0 ? (things.find((t) => t.id === id)?.start ?? "") : nameOf(id);
            return (
              <span
                key={s}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const dropped = e.dataTransfer.getData("text/plain");
                  if (!locked && !fixed && nameOf(dropped) !== "" && fits(row, s, dropped)) place(dropped, r, s);
                }}
              >
                {id === null ? (
                  <span className="bs-gap" role="img" aria-label={`${word("gap")} ${String(n)}`}>
                    …
                  </span>
                ) : (
                  <button
                    type="button"
                    className="bs-card bs-placed"
                    aria-label={`${ui["undo"] ?? ""} ${String(n)}: ${shown}`}
                    disabled={locked || fixed}
                    onClick={() => takeBack(r, s)}
                  >
                    {!isWord(id) && <span aria-hidden="true">{things.find((t) => t.id === id)?.emoji}</span>}
                    <span>{shown}</span>
                  </button>
                )}
              </span>
            );
          })}
          <span className="bs-dot" aria-hidden="true">
            .
          </span>
        </div>
      ))}
      <div className="bs-tray" role="group" aria-label={word("cards")}>
        {things.map((t) => card(t.id))}
        {BALANCE_WORDS.map((w) => card(w))}
      </div>
      <div className="bs-line">
        <button type="button" className="fg-go" disabled={locked || !full} onClick={() => send(lines.map((row) => row.join(".")).join("+"))}>
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
