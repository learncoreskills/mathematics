import { useId, useState } from "react";
import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import { speak } from "./ToyRoomGame.js";
import type { ParcelBalance } from "../../world-games/mysteryparcel.js";
import type { MysteryParcelGame as ParcelData } from "./types.js";

const CSS = `
.fg--w-mysteryparcel .mp-clue{box-sizing:border-box;width:100%;max-width:360px;padding:.4rem;border-radius:18px;border:4px solid var(--c1);background:#e3f2fd;align-self:center}
.fg--w-mysteryparcel svg{display:block;width:100%;height:auto}
.fg--w-mysteryparcel .mp-box,.fg--w-mysteryparcel .mp-row{display:flex;flex-wrap:wrap;gap:.5rem;justify-content:center;align-items:stretch;align-self:center}
.fg--w-mysteryparcel .mp-box{align-items:center;min-height:56px;min-width:14rem;padding:.3rem .8rem;border-radius:12px;border:3px dashed #6d4c41;background:#efebe9;font-weight:900;color:var(--ink)}
.fg--w-mysteryparcel .mp-in{font-size:1.8rem;line-height:1.2;padding:.1rem .5rem;border:3px solid #4e342e;border-radius:6px;background:#ffe0b2}
.fg--w-mysteryparcel .mp-say{align-items:center;font-size:1.2rem;font-weight:900;color:var(--ink);text-align:center}
.fg--w-mysteryparcel .mp-hear{min-width:52px;min-height:52px;border-radius:12px;border:4px solid var(--c1);background:#fff;font-size:1.4rem;cursor:pointer}
.fg--w-mysteryparcel .mp-card{box-sizing:border-box;flex:1 1 10rem;max-width:14rem;min-height:56px;display:flex;flex-direction:column;align-items:center;gap:.2rem;padding:.4rem;border-radius:14px;border:4px solid var(--c1);background:#e3f2fd;color:var(--ink);cursor:pointer}
.fg--w-mysteryparcel .mp-card[aria-pressed="true"]{background:#fff3c4;border-color:#6d4c41;box-shadow:0 0 0 4px #6d4c41}
.fg--w-mysteryparcel .mp-card:disabled{cursor:default}
.fg--w-mysteryparcel .mp-tick{font-size:1.6rem;line-height:1}
.fg--w-mysteryparcel .mp-mini{display:block;width:100%}
.fg--w-mysteryparcel .mp-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
`;

/** A two-pan balance; `items` are what lies in the left and right pan, `null` for the closed parcel. */
function Balance({ balance, items }: { balance: ParcelBalance; items: (string | null)[] }) {
  const drop = balance.tilt === "level" ? 0 : balance.tilt === "left" ? 34 : -34;
  const pans = [
    { x: 80, y: 66 + drop },
    { x: 320, y: 66 - drop },
  ];
  return (
    <svg viewBox="0 0 400 220" aria-hidden="true">
      <path d="M200 66L170 206h60z" fill="#8d6e63" stroke="#3e2723" strokeWidth="3" />
      <rect x="120" y="204" width="160" height="12" rx="5" fill="#3e2723" />
      <line x1={pans[0]!.x} y1={pans[0]!.y} x2={pans[1]!.x} y2={pans[1]!.y} stroke="#3e2723" strokeWidth="9" strokeLinecap="round" />
      <circle cx="200" cy="66" r="9" fill="#ffca28" stroke="#3e2723" strokeWidth="3" />
      {pans.map(({ x, y }, i) => (
        <g key={i}>
          <path d={`M${String(x)} ${String(y)}l-46 70M${String(x)} ${String(y)}l46 70`} stroke="#546e7a" strokeWidth="3" fill="none" />
          <path d={`M${String(x - 56)} ${String(y + 70)}h112q-10 20-56 20t-56-20z`} fill="#b0bec5" stroke="#37474f" strokeWidth="3" />
          {items[i] === null ? (
            <g>
              <rect x={x - 27} y={y + 22} width="54" height="48" rx="4" fill="#bc8f5f" stroke="#4e342e" strokeWidth="4" />
              <text x={x} y={y + 57} textAnchor="middle" fontSize="34" fontWeight="900" fill="#3e2723">
                ?
              </text>
            </g>
          ) : (
            <g>
              <rect x={x - 30} y={y + 18} width="60" height="52" rx="4" fill="#ffe0b2" stroke="#4e342e" strokeWidth="4" />
              <text x={x} y={y + 57} textAnchor="middle" fontSize="36">
                {items[i]}
              </text>
            </g>
          )}
        </g>
      ))}
    </svg>
  );
}

/** Mystery Parcel: learn how the parcel weighed, then find the box it could hold. Answer: box ids joined by `+`. */
export function MysteryParcelGame({ scene, outcome, onAnswer }: SceneRendererProps<ParcelData>) {
  useGameStyles("w-mysteryparcel", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { anchor, clue, says, things, many, words, skin, ui } = scene;
  const [inside, setInside] = useState<string[]>([]);
  const uid = useId();
  const word = (key: string) => words[key] ?? "";

  /** What is in the left and right pan. */
  const pans = <T,>(balance: ParcelBalance, mine: T, theirs: T): T[] => (balance.side === 0 ? [mine, theirs] : [theirs, mine]);
  /** A balance in words, for a screen reader. */
  const describe = (balance: ParcelBalance, mine: string) => {
    const height = (i: number) => (balance.tilt === "level" ? word("same") : (balance.tilt === "left") === (i === 0) ? word("down") : word("up"));
    const names = pans(balance, mine, anchor.name);
    return `${word("scale")} ${names.map((n, i) => `${word(i === 0 ? "left" : "right")}: ${n}, ${height(i)}.`).join(" ")}`;
  };

  const put = (id: string, toggle: boolean) => {
    if (locked) return;
    const has = inside.includes(id);
    if (has && !toggle) return;
    const next = has ? inside.filter((x) => x !== id) : many ? [...inside, id] : [id];
    // Kept in card order, which is how the answer is written.
    setInside(things.map((t): string => t.id).filter((x) => next.includes(x)));
    const name = things.find((t) => t.id === id)?.name ?? "";
    announce(`${name}: ${has ? (ui["undo"] ?? "") : word(many ? "ticked" : "inside")}`);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-mysteryparcel">
      {clue !== undefined && (
        <div className="mp-clue" role="img" aria-label={`${word("clue")} ${describe(clue, word("parcel"))}`}>
          <Balance balance={clue} items={pans<string | null>(clue, null, anchor.emoji)} />
        </div>
      )}
      {says !== undefined && (
        <div className="mp-row mp-say">
          <span className="mp-in" aria-hidden="true">
            📦
          </span>
          <span>{says}</span>
          <span className="mp-in" aria-hidden="true">
            {anchor.emoji}
          </span>
          <button type="button" className="mp-hear" aria-label={word("hear")} onClick={() => speak(says, word("lang"))}>
            🔊
          </button>
        </div>
      )}
      {!many && (
        <div
          className="mp-box"
          role="group"
          aria-label={word("inside")}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const id = e.dataTransfer.getData("text/plain");
            if (things.some((t) => t.id === id)) put(id, false);
          }}
        >
          <span aria-hidden="true">📦</span>
          <span>{word("inside")}:</span>
          {inside.length === 0 ? (
            <span>{word("empty")}</span>
          ) : (
            things
              .filter((t) => inside.includes(t.id))
              .map((t) => (
                <span key={t.id} className="mp-in" role="img" aria-label={t.name}>
                  {t.emoji}
                </span>
              ))
          )}
        </div>
      )}
      <div className="mp-row" role="group" aria-label={word("choices")}>
        {things.map((t) => (
          <button
            key={t.id}
            type="button"
            className="mp-card"
            aria-label={t.name}
            aria-describedby={`${uid}${t.id}`}
            aria-pressed={inside.includes(t.id)}
            disabled={locked}
            draggable={!locked && !many}
            onDragStart={(e) => e.dataTransfer.setData("text/plain", t.id)}
            onClick={() => put(t.id, true)}
          >
            {many && (
              <span className="mp-tick" aria-hidden="true">
                {inside.includes(t.id) ? "✅" : "⬜"}
              </span>
            )}
            <span className="mp-mini">
              <Balance balance={t.balance} items={pans(t.balance, t.emoji, anchor.emoji)} />
            </span>
            <span className="mp-sr" id={`${uid}${t.id}`}>
              {describe(t.balance, t.name)}
            </span>
          </button>
        ))}
      </div>
      <div className="mp-row">
        <button type="button" className="fg-go" disabled={locked || inside.length === 0} onClick={() => send(inside.join("+"))}>
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
