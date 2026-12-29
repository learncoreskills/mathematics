import { useState } from "react";
import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import { WEIGH_TAG_MAX, type WeighOffThing } from "../../world-games/weighoff.js";
import type { WeighOffGame as WeighData } from "./types.js";

const CSS = `
.fg--w-weighoff .wo-row{display:flex;flex-wrap:wrap;gap:.5rem;justify-content:center;align-self:center;width:100%;max-width:560px}
.fg--w-weighoff .wo-card{box-sizing:border-box;flex:1 1 150px;max-width:220px;padding:.4rem;border-radius:16px;border:4px solid var(--c1);background:#e3f2fd;display:flex;flex-direction:column;gap:.3rem}
.fg--w-weighoff svg{display:block;width:100%;height:auto}
.fg--w-weighoff .wo-step{display:flex;gap:.3rem;justify-content:center;align-items:center}
.fg--w-weighoff .wo-tag{min-width:3.4rem;text-align:center;font-size:1.2rem;font-weight:900;color:var(--ink);background:#fff;border:3px dashed #6d4c41;border-radius:10px;padding:.2rem}
.fg--w-weighoff .wo-btn{box-sizing:border-box;min-width:52px;min-height:52px;padding:0 .6rem;border-radius:12px;border:4px solid var(--c1);background:#fff;color:var(--ink);font-size:1.2rem;font-weight:900;cursor:pointer}
.fg--w-weighoff .wo-btn[aria-pressed="true"]{background:#fff3c4;border-color:#6d4c41;box-shadow:0 0 0 4px #6d4c41}
.fg--w-weighoff .wo-btn:disabled{opacity:.45;cursor:default}
.fg--w-weighoff .wo-big{align-self:center;width:100%;max-width:360px}
.fg--w-weighoff .wo-order{font-size:1.5rem;font-weight:900;color:var(--ink);text-align:center}
`;

const FONT = { small: 22, mid: 32, big: 42 } as const;

function Pan({ x, y }: { x: number; y: number }) {
  return <path d={`M${String(x - 46)} ${String(y)}h92q-8 14-46 14t-46-14z`} fill="#b0bec5" stroke="#37474f" strokeWidth="3" />;
}

/** A balance drawn with its beam and two pans; `lean` 1 puts the left side down, -1 the right side. */
function Beam({ lean }: { lean: number }) {
  const l = 30 + lean * 16;
  const r = 30 - lean * 16;
  return (
    <>
      <path d="M110 30L94 134h32z" fill="#8d6e63" stroke="#3e2723" strokeWidth="3" />
      <line x1="55" y1={l} x2="165" y2={r} stroke="#3e2723" strokeWidth="7" strokeLinecap="round" />
      <path d={`M55 ${String(l)}l-40 62M55 ${String(l)}l40 62M165 ${String(r)}l-40 62M165 ${String(r)}l40 62`} stroke="#546e7a" strokeWidth="2" fill="none" />
      <Pan x={55} y={l + 62} />
      <Pan x={165} y={r + 62} />
    </>
  );
}

function SmallScale({ thing, label }: { thing: WeighOffThing; label: string }) {
  return (
    <svg role="img" aria-label={label} viewBox="0 0 220 138">
      <Beam lean={0} />
      <text x="55" y="88" textAnchor="middle" fontSize={FONT[thing.size]}>
        {thing.emoji}
      </text>
      {thing.columns.flatMap((n, c) =>
        Array.from({ length: n }, (_, i) => (
          <rect key={`${String(c)}-${String(i)}`} className="wo-cube" x={129 + c * 15} y={78 - i * 14} width="12" height="12" rx="2" fill="#ffb300" stroke="#4e342e" strokeWidth="2" />
        )),
      )}
    </svg>
  );
}

/** Weigh-Off: tag each level balance with its cube count, then tip the big scale or order the objects. Answer: `ok-L`. */
export function WeighOffGame({ scene, outcome, onAnswer }: SceneRendererProps<WeighData>) {
  useGameStyles("w-weighoff", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { things, words, skin, ui } = scene;
  const [tags, setTags] = useState<number[]>(() => things.map(() => 0));
  const [side, setSide] = useState<"L" | "R" | "E" | null>(null);
  const [order, setOrder] = useState<number[]>([]);
  const word = (key: keyof WeighData["words"]) => words[key];
  const three = things.length === 3;
  const chosen = three ? order.length === things.length : side !== null;
  const ready = chosen && tags.every((n) => n > 0);

  const setTag = (i: number, n: number) => {
    if (locked || n < 0 || n > WEIGH_TAG_MAX) return;
    setTags(tags.map((old, j) => (j === i ? n : old)));
    announce(`${word("tag")} ${things[i]!.name}: ${String(n)}`);
  };

  const rank = (i: number) => {
    if (locked) return;
    const next = order.includes(i) ? order.filter((j) => j !== i) : [...order, i];
    setOrder(next);
    announce(`${word("order")}: ${next.map((j) => things[j]!.name).join(", ")}`);
  };

  const answer = () => {
    const counted = things.every((t, i) => tags[i] === t.weight);
    send(`${counted ? "ok" : "off"}-${three ? order.join("") : (side ?? "")}`);
  };

  const tip = (value: "L" | "R" | "E", label: string, face: string) => (
    <button
      type="button"
      className="wo-btn"
      aria-label={label}
      aria-pressed={side === value}
      disabled={locked}
      onClick={() => {
        setSide(value);
        announce(label);
      }}
    >
      <span aria-hidden="true">{face}</span>
    </button>
  );

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-weighoff">
      <div className="wo-row">
        {things.map((thing, i) => (
          <div className="wo-card" key={thing.id}>
            {/* The picture is described by its stacks, so the total still has to be worked out. */}
            <SmallScale thing={thing} label={`${word("scale")}: ${thing.name}. ${word("stacks")}: ${thing.columns.filter((n) => n > 0).join(", ")}.`} />
            <div className="wo-step">
              <button type="button" className="wo-btn" aria-label={`${word("remove")}: ${thing.name}`} disabled={locked || tags[i] === 0} onClick={() => setTag(i, tags[i]! - 1)}>
                <span aria-hidden="true">－</span>
              </button>
              <span className="wo-tag">{tags[i] === 0 ? "?" : tags[i]} 🟨</span>
              <button type="button" className="wo-btn" aria-label={`${word("add")}: ${thing.name}`} disabled={locked || tags[i] === WEIGH_TAG_MAX} onClick={() => setTag(i, tags[i]! + 1)}>
                <span aria-hidden="true">＋</span>
              </button>
            </div>
          </div>
        ))}
      </div>
      {three ? (
        <>
          <div className="wo-row" role="group" aria-label={word("order")}>
            {things.map((thing, i) => (
              <button key={thing.id} type="button" className="wo-btn" aria-label={`${word("choose")}: ${thing.name}`} aria-pressed={order.includes(i)} disabled={locked} onClick={() => rank(i)}>
                <span aria-hidden="true">
                  {thing.emoji}
                  {order.includes(i) ? ` ${String(order.indexOf(i) + 1)}` : ""}
                </span>
              </button>
            ))}
          </div>
          <div className="wo-order" aria-hidden="true">
            🏋️ {[0, 1, 2].map((slot) => (order[slot] === undefined ? "□" : things[order[slot]!]!.emoji)).join(" › ")} 🪶
          </div>
        </>
      ) : (
        <>
          <div className="wo-big">
            <svg role="img" aria-label={word("big")} viewBox="0 0 220 138">
              <Beam lean={side === "L" ? 1 : side === "R" ? -1 : 0} />
              {things.map((thing, i) => (
                <text key={thing.id} x={i === 0 ? 55 : 165} y={88 + (side === "L" ? 16 : side === "R" ? -16 : 0) * (i === 0 ? 1 : -1)} textAnchor="middle" fontSize={FONT.mid}>
                  {thing.emoji}
                </text>
              ))}
            </svg>
          </div>
          <div className="wo-row">
            {tip("L", `${word("down")}: ${things[0]!.name}`, `${things[0]!.emoji} ⬇`)}
            {tip("E", word("level"), "⚖️ =")}
            {tip("R", `${word("down")}: ${things[1]!.name}`, `${things[1]!.emoji} ⬇`)}
          </div>
        </>
      )}
      <div className="wo-row">
        <button type="button" className="fg-go" disabled={locked || !ready} onClick={answer}>
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
