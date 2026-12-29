import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { ASK, BLANK, CROC_MAX, judgeCroc,type CrocAnswer, type Mouth } from "../../world-games/crocmouth.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { CrocMouthGame as CrocMouthData } from "./types.js";

const CSS = `
.fg--w-crocmouth .cm-rule{margin:0;padding:.3rem .9rem;border-radius:18px;background:#fff7c2;border:3px solid #c99a00;color:var(--ink);font-weight:900;text-align:center}
.fg--w-crocmouth .cm-creek{display:grid;gap:10px;width:min(94vw,460px)}
.fg--w-crocmouth .cm-row{display:grid;justify-items:center;gap:6px;padding:8px 4px;border-radius:22px;background:#cfeefc;border:4px solid var(--c1)}
.fg--w-crocmouth .cm-line{display:flex;align-items:center;justify-content:center;gap:4px}
.fg--w-crocmouth .cm-num{display:grid;place-items:center;width:52px;height:58px;border-radius:12px;border:3px solid #8a5a2b;background:#f6dfb3;color:var(--ink);font-size:2rem;font-weight:900}
.fg--w-crocmouth .cm-blank{border-style:dashed;background:#fff}
.fg--w-crocmouth .cm-croc{display:grid;place-items:center;width:82px;height:58px;font-size:2.6rem}
.fg--w-crocmouth .cm-choices{display:flex;flex-wrap:wrap;justify-content:center;gap:8px}
.fg--w-crocmouth .cm-choice{display:grid;place-items:center;min-width:56px;min-height:52px;padding:2px 6px;border-radius:14px;border:3px solid #3f8f4a;background:#fff;color:var(--ink);font-size:1.7rem;font-weight:900;cursor:pointer}
.fg--w-crocmouth .cm-choice[aria-pressed="true"]{border-color:#c99a00;background:#fff7c2;box-shadow:0 0 0 3px #c99a00}
.fg--w-crocmouth .cm-how{margin:0;color:var(--ink);font-weight:800;text-align:center}
.fg--w-crocmouth .cm-path{display:flex;flex-wrap:wrap;justify-content:center;gap:3px;width:min(94vw,520px);margin:0;padding:0;list-style:none}
.fg--w-crocmouth .cm-stone{display:grid;place-items:center;width:34px;height:34px;border-radius:50%;background:#d9d4cb;color:var(--ink);font-weight:900}
`;

const MOUTHS: Mouth[] = ["left", "shut", "right"];
const TEETH_UP = "M34 30l5 9 5-12 6 9 5-12 6 9 5-12 6 9 5-11 5 7";
const TEETH_DOWN = "M34 40l5-9 5 12 6-9 5 12 6-9 5 12 6-9 5 11 5-7";

/** A crocodile head. "right" opens toward the right (like <), "left" toward the left (like >), "shut" is flat (like =). */
function Croc({ mouth, width }: { mouth: Mouth; width: number }) {
  return (
    <svg viewBox="0 0 100 70" width={width} height={width * 0.7} aria-hidden="true" focusable="false">
      <g transform={mouth === "left" ? "matrix(-1 0 0 1 100 0)" : undefined}>
        {mouth === "shut" ? (
          <>
            <rect x="6" y="16" width="88" height="14" rx="7" fill="#3f8f4a" />
            <rect x="6" y="40" width="88" height="14" rx="7" fill="#3f8f4a" />
            <path d="M14 30l6 6 6-6 6 6 6-6M56 40l6-6 6 6 6-6 6 6" fill="#fff" stroke="#8a9a8a" strokeWidth="1" />
            <circle cx="20" cy="15" r="8" fill="#3f8f4a" />
            <circle cx="20" cy="14" r="3.5" fill="#1d2b1f" />
          </>
        ) : (
          <>
            <path d={`${TEETH_UP}L86 12 30 34Z`} fill="#fff" stroke="#8a9a8a" strokeWidth="1" />
            <path d={`${TEETH_DOWN}L86 58 30 36Z`} fill="#fff" stroke="#8a9a8a" strokeWidth="1" />
            <path d="M4 35L92 3 97 14 30 35 97 56 92 67Z" fill="#3f8f4a" stroke="#2c6a35" strokeWidth="2" strokeLinejoin="round" />
            <circle cx="28" cy="21" r="8" fill="#3f8f4a" />
            <circle cx="29" cy="20" r="3.5" fill="#1d2b1f" />
          </>
        )}
      </g>
    </svg>
  );
}

/** Crocodile Mouth: turn each mouth toward the bigger number, or put a number card where the question mark is. */
export function CrocMouthGame({ scene, outcome, onAnswer }: SceneRendererProps<CrocMouthData>) {
  useGameStyles("w-crocmouth", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { rows, path, words, skin, ui } = scene;
  const [answers, setAnswers] = useState<CrocAnswer[]>(() => rows.map((r) => ({ mouths: r.mouths.map(() => null), card: null })));

  const mouthName: Record<Mouth, string> = { left: words.openLeft, shut: words.shut, right: words.openRight };
  const rowName = (i: number) => `${words.row} ${String(i + 1)}`;

  const turn = (i: number, mouth: Mouth) => {
    setAnswers((old) => old.map((a, k) => (k === i ? { ...a, mouths: [mouth] } : a)));
    announce(`${rowName(i)}: ${mouthName[mouth]}`);
  };
  const feed = (i: number, card: number) => {
    setAnswers((old) => old.map((a, k) => (k === i ? { ...a, card } : a)));
    announce(`${rowName(i)}: ${words.put} ${String(card)}`);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-crocmouth">
      <p className="cm-rule">{words.rule}</p>
      <div className="cm-creek" role="group" aria-label={words.creek}>
        {rows.map((row, i) => {
          const answer = answers[i]!;
          return (
            <div key={i} className="cm-row" role="group" aria-label={rowName(i)}>
              <div className="cm-line">
                {row.slots.map((slot, j) => {
                  const shown = slot === BLANK ? answer.card : slot;
                  const given = row.mouths[j];
                  const set = given === ASK ? (answer.mouths[j] ?? null) : (given ?? null);
                  return (
                    <span key={j} className="cm-line">
                      <span
                        className={slot === BLANK ? "cm-num cm-blank" : "cm-num"}
                        role="img"
                        aria-label={`${slot === BLANK ? words.question : words.number}${shown === null ? "" : ` ${String(shown)}`}`}
                      >
                        {shown ?? "?"}
                      </span>
                      {j < row.mouths.length && (
                        <span className="cm-croc" role="img" aria-label={`${words.croc}: ${set === null ? words.asleep : mouthName[set]}`}>
                          {set === null ? <span aria-hidden="true">🐊</span> : <Croc mouth={set} width={82} />}
                        </span>
                      )}
                    </span>
                  );
                })}
              </div>
              <div className="cm-choices">
                {row.cards.length === 0
                  ? MOUTHS.map((mouth) => (
                      <button
                        key={mouth}
                        type="button"
                        className="cm-choice"
                        aria-label={`${rowName(i)}, ${mouthName[mouth]}`}
                        aria-pressed={answer.mouths[0] === mouth}
                        disabled={locked}
                        onClick={() => turn(i, mouth)}
                      >
                        <Croc mouth={mouth} width={54} />
                      </button>
                    ))
                  : row.cards.map((card) => (
                      <button
                        key={card}
                        type="button"
                        className="cm-choice"
                        aria-label={`${rowName(i)}, ${words.put} ${String(card)}`}
                        aria-pressed={answer.card === card}
                        disabled={locked}
                        onClick={() => feed(i, card)}
                      >
                        {card}
                      </button>
                    ))}
              </div>
            </div>
          );
        })}
      </div>
      <p className="cm-how">{words.how}</p>
      {path && (
        <ol className="cm-path" aria-label={words.path}>
          {Array.from({ length: CROC_MAX + 1 }, (_, n) => (
            <li key={n} className="cm-stone">
              {n}
            </li>
          ))}
        </ol>
      )}
      <button type="button" className="fg-go" disabled={locked} onClick={() => send(judgeCroc(rows, answers))}>
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
