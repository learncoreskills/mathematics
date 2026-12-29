import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { MoreChuteGame as MoreChuteData } from "./types.js";

const CSS = `
.fg--w-morechute .mc-say{margin:0;font-size:1.15rem;font-weight:800;text-align:center}
.fg--w-morechute .mc-belt{display:flex;justify-content:center;gap:.4rem;margin:0;padding:.25rem .6rem;list-style:none;border-radius:12px;background:#bfe3f5}
.fg--w-morechute .mc-belt li{min-width:34px;text-align:center;font-weight:800;border-radius:8px;border:2px solid var(--ink);background:#d9b380}
.fg--w-morechute .mc-belt li[data-state="now"]{background:#ffe27a;border-width:4px}
.fg--w-morechute .mc-belt li[data-state="gone"]{opacity:.35}
.fg--w-morechute .mc-raft{width:min(94vw,360px);box-sizing:border-box;border:4px solid #8a5a2b;border-radius:18px;background:#f3ddb5;overflow:hidden}
.fg--w-morechute .mc-side{display:flex;align-items:center}
.fg--w-morechute .mc-side + .mc-side{border-top:5px dashed #8a5a2b}
.fg--w-morechute .mc-side[data-who="otter"]{background:#fff3c4}
.fg--w-morechute .mc-who{width:44px;text-align:center;font-size:2rem}
.fg--w-morechute .mc-field{position:relative;flex:1;height:108px;min-width:0}
.fg--w-morechute button.mc-item{position:absolute;width:48px;height:48px;margin:-24px 0 0 -24px;padding:0;border:3px solid transparent;border-radius:50%;background:transparent;line-height:1;cursor:pointer}
.fg--w-morechute button.mc-item[aria-pressed="true"]{background:#fff;border-color:var(--ink)}
.fg--w-morechute button.mc-item:disabled{cursor:default}
.fg--w-morechute .mc-big{font-size:2.3rem}
.fg--w-morechute .mc-mid{font-size:1.9rem}
.fg--w-morechute .mc-small{font-size:1.35rem}
.fg--w-morechute .mc-chutes{display:flex;justify-content:center;gap:.4rem;width:min(94vw,360px)}
.fg--w-morechute button.mc-chute{flex:1;min-height:104px;padding:.3rem .2rem;border:3px solid var(--c1);border-radius:8px 8px 26px 26px;background:#fff;color:var(--ink);font-size:1.1rem;font-weight:800;cursor:pointer;box-shadow:0 5px 0 rgba(0,0,0,.2)}
.fg--w-morechute button.mc-chute span{display:block;font-size:.95rem;line-height:1.25;white-space:nowrap}
.fg--w-morechute button.mc-chute:disabled{cursor:default;box-shadow:none}
.fg--w-morechute .mc-gone{min-height:1.4rem;color:#8a5a2b}
.fg--w-morechute .mc-row{display:flex;justify-content:center;gap:.6rem}
.fg--w-morechute .mc-row button{min-width:96px;min-height:52px}
.fg--w-morechute button.mc-back{border:3px solid var(--ink);border-radius:14px;background:#fff;color:var(--ink);font-size:1.1rem;font-weight:800;cursor:pointer}
.fg--w-morechute button.mc-back:disabled{cursor:default;opacity:.4}
`;

type Chute = "more" | "same" | "fewer";
type Who = "otter" | "beaver";

const FACES: Record<Who, string> = { otter: "🦦", beaver: "🦫" };
/** Each chute shows its meaning in dots: the otter's row against the beaver's. */
const SIGNS: Record<Chute, [string, string]> = { more: ["●●●", "●"], same: ["●●", "●●"], fewer: ["●", "●●●"] };
const ROW = 52;

/** More, Fewer, Same Chute: compare the two sides of each raft and send it down the chute that fits the otter. */
export function MoreChuteGame({ scene, outcome, onAnswer }: SceneRendererProps<MoreChuteData>) {
  useGameStyles("w-morechute", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { rafts, words, skin, ui } = scene;
  const [sent, setSent] = useState<Chute[]>([]);
  const [marks, setMarks] = useState<string[]>([]);
  const at = sent.length;
  const raft = rafts[at];

  const toggle = (key: string) => setMarks(marks.includes(key) ? marks.filter((m) => m !== key) : [...marks, key]);
  const slide = (chute: Chute) => {
    setSent([...sent, chute]);
    announce(`${words.raft} ${String(at + 1)}: ${words[chute]}`);
  };

  const side = (who: Who) => {
    const group = raft![who];
    return (
      <div className="mc-side" data-who={who}>
        <span className="mc-who" aria-hidden="true">
          {FACES[who]}
        </span>
        <div className="mc-field" role="group" aria-label={words[who]}>
          {group.spots.map((s, i) => {
            const key = `${String(at)}-${who}-${String(i)}`;
            return (
              <button
                key={key}
                type="button"
                className={`mc-item mc-${group.size}`}
                style={{ left: `${String(((s.col + 0.5) * 100) / 6 + s.dx)}%`, top: (group.spots.every((p) => p.row === 0) ? 28 : 2) + (s.row + 0.5) * ROW + s.dy * 2 }}
                aria-label={`${words[who]}: ${raft!.thing} ${String(i + 1)}`}
                aria-pressed={marks.includes(key)}
                disabled={locked}
                onClick={() => toggle(key)}
              >
                <span aria-hidden="true">{raft!.face}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-morechute">
      <p className="mc-say">
        <span aria-hidden="true">{raft ? "🦦 👇 " : "👇 "}</span>
        {raft ? words.say : words.done}
      </p>
      <ol className="mc-belt" aria-label={words.belt}>
        {rafts.map((_, i) => (
          <li key={i} data-state={i < at ? "gone" : i === at ? "now" : "next"} aria-current={i === at ? "step" : undefined}>
            {i + 1}
          </li>
        ))}
      </ol>
      {raft && (
        <div className="mc-raft" role="group" aria-label={`${words.raft} ${String(at + 1)}`}>
          {side("otter")}
          {side("beaver")}
        </div>
      )}
      <div className="mc-chutes" role="group" aria-label={words.chutes}>
        {(["more", "same", "fewer"] as const).map((chute) => (
          <button key={chute} type="button" className="mc-chute" aria-label={words[chute]} disabled={locked || !raft} onClick={() => slide(chute)}>
            {words[chute]}
            <span aria-hidden="true">🦦 {SIGNS[chute][0]}</span>
            <span aria-hidden="true">🦫 {SIGNS[chute][1]}</span>
            <span className="mc-gone" aria-hidden="true">
              {sent.map((c, i) => (c === chute ? `🪵${String(i + 1)} ` : "")).join("")}
            </span>
          </button>
        ))}
      </div>
      <p className="fg-sr" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clipPath: "inset(50%)" }}>
        {words.sent}: {sent.map((c, i) => `${words.raft} ${String(i + 1)} ${words[c]}`).join(", ")}
      </p>
      <div className="mc-row">
        <button type="button" className="mc-back" aria-label={words.back} disabled={locked || at === 0} onClick={() => setSent(sent.slice(0, -1))}>
          <span aria-hidden="true">↩ </span>
          {words.back}
        </button>
        {!raft && (
          <button type="button" className="fg-go" aria-label={words.check} disabled={locked} onClick={() => send(sent.join(","))}>
            <span aria-hidden="true">✔ </span>
            {words.check}
          </button>
        )}
      </div>
      {region}
    </GameShell>
  );
}
