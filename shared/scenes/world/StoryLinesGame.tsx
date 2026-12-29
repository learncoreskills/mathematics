import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { StoryLinesGame as StoryLinesData } from "./types.js";

const CSS = `
.fg--w-storylines .sl-how{margin:0;max-width:30rem;font-weight:700;color:var(--ink);text-align:center}
.fg--w-storylines .sl-board{display:flex;align-items:stretch;width:min(96vw,460px);height:390px}
.fg--w-storylines .sl-shore{display:flex;flex-direction:column}
.fg--w-storylines .sl-left{flex:1 1 0;min-width:0}
.fg--w-storylines .sl-right{flex:0 0 104px}
.fg--w-storylines .sl-cell{flex:1 1 0;min-height:0;display:flex;padding:4px 0}
.fg--w-storylines .sl-btn{width:100%;display:flex;align-items:center;justify-content:center;gap:3px;box-sizing:border-box;border:3px solid var(--c1);border-radius:14px;background:#fff;color:#1d1208;cursor:pointer;padding:2px 4px;touch-action:none}
.fg--w-storylines .sl-btn[aria-pressed="true"]{outline:4px solid var(--c2);outline-offset:1px}
.fg--w-storylines .sl-btn:disabled{cursor:default}
.fg--w-storylines .sl-num{justify-content:flex-start;font-size:1.05rem;font-weight:800;white-space:nowrap}
.fg--w-storylines .sl-badge{flex:0 0 auto;width:20px;height:20px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:#fff;font-size:.8rem;font-weight:800}
.fg--w-storylines .sl-none{visibility:hidden}
.fg--w-storylines .sl-group{flex:1 1 0;display:flex;flex-direction:column;align-items:center;justify-content:center;align-self:stretch;margin:2px 0;border-radius:10px;min-width:0}
.fg--w-storylines .sl-sand{background:#f1d9a3}
.fg--w-storylines .sl-water{background:#bfe4f2}
.fg--w-storylines .sl-things{display:grid;grid-template-columns:repeat(4,auto);font-size:.85rem;line-height:1.3}
.fg--w-storylines .sl-tag{font-size:.7rem;font-weight:800}
.fg--w-storylines .sl-arrow{flex:0 0 auto;display:flex;flex-direction:column;align-items:center;font-size:1.3rem;font-weight:900;line-height:1}
.fg--w-storylines .sl-lines{flex:0 0 32px;height:100%}
`;

const INK = ["#b3121b", "#1352a1", "#5b2a86"] as const;
const LETTERS = ["A", "B", "C"] as const;

/** Story Match Lines: tap (or drag) from a story picture to its number sentence, three times, then check. */
export function StoryLinesGame({ scene, outcome, onAnswer }: SceneRendererProps<StoryLinesData>) {
  useGameStyles("w-storylines", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { mode, stories, sentences, words, skin, ui } = scene;
  const [links, setLinks] = useState<(string | undefined)[]>(() => stories.map(() => undefined));
  const [held, setHeld] = useState<number>();

  const link = (story: number, id: string): void => {
    // A sentence holds one line, so it moves over from any story that had it.
    setLinks(links.map((l, i) => (i === story ? id : l === id ? undefined : l)));
    setHeld(undefined);
    announce(`${words.story} ${LETTERS[story]!}: ${words.linked} ${sentences.find((s) => s.id === id)?.label ?? ""}`);
  };
  const drop = (story: number, x: number, y: number): void => {
    if (typeof document.elementFromPoint !== "function") return;
    const id = document.elementFromPoint(x, y)?.closest("[data-sl]")?.getAttribute("data-sl");
    if (id !== null && id !== undefined) link(story, id);
  };
  const things = (icon: string, n: number) => (
    <span className="sl-things" aria-hidden="true">
      {Array.from({ length: n }, (_, i) => (
        <span key={i}>{icon}</span>
      ))}
    </span>
  );
  const rowY = (i: number, of: number): number => ((i + 0.5) * 300) / of;

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-storylines">
      <p className="sl-how">{words.how}</p>
      <div className="sl-board">
        <div className="sl-shore sl-left" role="group" aria-label={words.stories}>
          {stories.map((s, i) => {
            const now = links[i];
            const picture =
              mode === "after"
                ? `${words.first} ${String(s.left)} ${s.icon}. ${words.then} ${String(s.right)} ${s.icon}.`
                : `${words.sand} ${String(s.left)} ${s.icon}. ${s.join ? words.come : words.go} ${String(s.right)} ${s.icon}.`;
            const line = now === undefined ? words.free : `${words.linked} ${sentences.find((x) => x.id === now)?.label ?? ""}`;
            return (
              <div key={i} className="sl-cell">
                <button
                  type="button"
                  className="sl-btn"
                  aria-label={`${words.story} ${LETTERS[i]!}. ${picture} ${line}`}
                  aria-pressed={held === i}
                  disabled={locked}
                  onClick={() => setHeld(held === i ? undefined : i)}
                  onPointerUp={(e) => drop(i, e.clientX, e.clientY)}
                >
                  <span className="sl-badge" style={{ background: INK[i] }} aria-hidden="true">
                    {LETTERS[i]}
                  </span>
                  <span className="sl-group sl-sand">
                    {mode === "after" ? <span className="sl-tag">{words.first}</span> : null}
                    {things(s.icon, s.left)}
                  </span>
                  <span className="sl-arrow" aria-hidden="true">
                    {mode === "after" || !s.join ? "➜" : "⬅"}
                    {mode === "after" ? null : <span className="sl-tag">{s.join ? words.come : words.go}</span>}
                  </span>
                  <span className={`sl-group ${mode === "after" ? "sl-sand" : "sl-water"}`}>
                    {mode === "after" ? <span className="sl-tag">{words.then}</span> : null}
                    {things(s.icon, s.right)}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
        <svg className="sl-lines" viewBox="0 0 100 300" preserveAspectRatio="none" aria-hidden="true">
          {links.map((id, i) => {
            const j = sentences.findIndex((s) => s.id === id);
            return j < 0 ? null : <line key={i} x1="0" y1={rowY(i, stories.length)} x2="100" y2={rowY(j, sentences.length)} stroke={INK[i]} strokeWidth="5" vectorEffect="non-scaling-stroke" />;
          })}
        </svg>
        <div className="sl-shore sl-right" role="group" aria-label={words.sentences}>
          {sentences.map((s) => {
            const owner = links.indexOf(s.id);
            return (
              <div key={s.id} className="sl-cell">
                <button
                  type="button"
                  className="sl-btn sl-num"
                  data-sl={s.id}
                  aria-label={`${words.sentence} ${s.label}`}
                  disabled={locked}
                  onClick={() => {
                    if (held !== undefined) link(held, s.id);
                  }}
                >
                  <span className={`sl-badge${owner < 0 ? " sl-none" : ""}`} style={{ background: INK[owner] ?? "transparent" }} aria-hidden="true">
                    {LETTERS[owner]}
                  </span>
                  {s.label}
                </button>
              </div>
            );
          })}
        </div>
      </div>
      <button type="button" className="fg-go" disabled={locked || links.includes(undefined)} onClick={() => send(links.join(";"))}>
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
