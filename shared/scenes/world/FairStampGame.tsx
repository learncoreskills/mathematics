import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { CAKE_R, cardIsFair, stampId } from "../../world-games/fairstamp.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { FairStampGame as StampData } from "./types.js";

const CSS = `
.fg--w-fairstamp .fs-how{margin:0;font-weight:700;color:var(--ink);text-align:center;max-width:min(96vw,460px)}
.fg--w-fairstamp .fs-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(168px,1fr));gap:.7rem;width:min(96vw,470px)}
.fg--w-fairstamp .fs-card{position:relative;display:flex;flex-direction:column;align-items:center;gap:.4rem;padding:.5rem .4rem .45rem;border-radius:18px;background:#fff;border:4px solid var(--c1)}
.fg--w-fairstamp .fs-card.fs-bad{border-style:dashed;border-color:#c0392b}
.fg--w-fairstamp .fs-no{position:absolute;top:-12px;left:-6px;min-width:30px;height:30px;display:grid;place-items:center;border-radius:50%;background:var(--c2);color:var(--ink);font-weight:900;border:3px solid #fff}
.fg--w-fairstamp .fs-pic{position:relative;display:flex;align-items:center;justify-content:center;width:100%;min-height:104px}
.fg--w-fairstamp .fs-cake{width:min(34vw,128px);height:auto;overflow:visible}
.fg--w-fairstamp .fs-plates{display:flex;justify-content:center;gap:.3rem;width:100%}
.fg--w-fairstamp .fs-friend{display:flex;flex-direction:column;align-items:center;gap:.15rem;flex:1 1 0;min-width:0}
.fg--w-fairstamp .fs-face{font-size:1.5rem;line-height:1}
.fg--w-fairstamp .fs-plate{position:relative;box-sizing:border-box;width:100%;min-height:68px;padding:.25rem;display:flex;align-items:center;justify-content:center;border-radius:50% / 42%;border:4px solid var(--c1);background:color-mix(in srgb,var(--c2) 14%,white)}
.fg--w-fairstamp .fs-items{display:flex;flex-wrap:wrap;justify-content:center;gap:1px 2px;font-size:1.2rem;line-height:1.1}
.fg--w-fairstamp .fs-scat .fs-items span:nth-child(3n+1){transform:rotate(-14deg) translateY(2px)}
.fg--w-fairstamp .fs-scat .fs-items span:nth-child(3n+2){transform:translateY(-3px) rotate(10deg)}
.fg--w-fairstamp .fs-scat .fs-items span:nth-child(3n){transform:translateX(2px) rotate(-5deg)}
.fg--w-fairstamp .fs-badge{position:absolute;top:-11px;right:-6px;min-width:28px;height:28px;display:grid;place-items:center;border-radius:50%;background:var(--c2);color:var(--ink);font-size:1rem;font-weight:900;border:3px solid #fff}
.fg--w-fairstamp .fs-seal{position:absolute;right:2px;bottom:-4px;width:40px;height:40px;display:grid;place-items:center;border-radius:50%;font-size:1.5rem;font-weight:900;color:#fff;border:3px solid #fff;transform:rotate(-12deg);pointer-events:none}
.fg--w-fairstamp .fs-seal.fs-yes{background:#2e8b57}
.fg--w-fairstamp .fs-seal.fs-no2{background:#c0392b}
.fg--w-fairstamp .fs-btns{display:flex;gap:.35rem;width:100%}
.fg--w-fairstamp .fs-b{flex:1 1 0;min-height:48px;min-width:48px;padding:0 .3rem;border-radius:14px;border:4px solid var(--c1);background:#fff;color:var(--ink);font-size:1rem;font-weight:800;cursor:pointer;touch-action:manipulation}
.fg--w-fairstamp .fs-b[aria-pressed="true"].fs-fairbtn{background:#2e8b57;border-color:#2e8b57;color:#fff}
.fg--w-fairstamp .fs-b[aria-pressed="true"].fs-notbtn{background:#c0392b;border-color:#c0392b;color:#fff}
.fg--w-fairstamp .fs-b:focus-visible,.fg--w-fairstamp .fs-check:focus-visible{outline:4px solid var(--c2);outline-offset:2px}
.fg--w-fairstamp .fs-b:disabled,.fg--w-fairstamp .fs-check:disabled{opacity:.6;cursor:default}
.fg--w-fairstamp .fs-check{min-width:150px;min-height:52px;border-radius:14px;border:4px solid var(--c1);background:#fff;color:var(--ink);font-size:1.3rem;font-weight:800;cursor:pointer;touch-action:manipulation}
.fg--w-fairstamp .fs-look{margin:0;font-size:.9rem;font-weight:800;color:#c0392b;text-align:center}
`;

const FILL = ["#ffe0a8", "#bfe6ff", "#e6d0ff"] as const;
const CUT = "#7a4a1e";

type Card = StampData["cards"][number];
type Part = Card["parts"][number];

const f2 = (n: number): string => n.toFixed(2);

function pathOf(part: Part): string {
  if (part.arc.length === 2) {
    const a0 = part.arc[0] ?? 0;
    const a1 = part.arc[1] ?? 0;
    const at = (deg: number): string => {
      const r = (deg * Math.PI) / 180;
      return `${f2(60 + CAKE_R * Math.sin(r))} ${f2(60 - CAKE_R * Math.cos(r))}`;
    };
    return `M60 60 L${at(a0)} A${String(CAKE_R)} ${String(CAKE_R)} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${at(a1)} Z`;
  }
  const pairs: string[] = [];
  for (let i = 0; i + 1 < part.pts.length; i += 2) pairs.push(`${i === 0 ? "M" : "L"}${f2(part.pts[i]!)} ${f2(part.pts[i + 1]!)}`);
  return `${pairs.join(" ")} Z`;
}

function CakePicture({ card }: { card: Card }) {
  return (
    <svg className="fs-cake" viewBox={`-4 -4 128 ${String(card.vh + 8)}`} aria-hidden="true" focusable="false">
      {card.parts.map((p, i) => (
        <path key={i} d={pathOf(p)} fill={FILL[p.who] ?? FILL[0]} stroke={CUT} strokeWidth="3" strokeLinejoin="round" />
      ))}
      {card.parts.map((p, i) => (
        <text key={`f${String(i)}`} x={f2(p.at[0])} y={f2(p.at[1])} fontSize="21" textAnchor="middle" dominantBaseline="central">
          {card.friends[p.who]?.icon ?? ""}
        </text>
      ))}
    </svg>
  );
}

/** Fair or Not Fair?: stamp every finished share fair or not fair, then check. */
export function FairStampGame({ scene, outcome, onAnswer }: SceneRendererProps<StampData>) {
  useGameStyles("w-fairstamp", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { cards, numbers, scatter, words, skin, ui } = scene;
  const [stamps, setStamps] = useState<Record<string, boolean | undefined>>({});
  const done = cards.every((c) => stamps[c.id] !== undefined);

  const stamp = (id: string, fair: boolean, no: number): void => {
    if (locked) return;
    setStamps({ ...stamps, [id]: fair });
    announce(`${words.card} ${String(no)}: ${fair ? words.fair : words.notFair}`);
  };
  const check = (): void => {
    if (locked || !done) return;
    send(stampId(cards, cards.map((c) => stamps[c.id] === true)));
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-fairstamp">
      <p className="fs-how">{words.how}</p>
      <div className="fs-grid">
        {cards.map((c, i) => {
          const said = stamps[c.id];
          const slip = outcome !== "pending" && said !== undefined && said !== cardIsFair(c);
          const label =
            c.type === "plates"
              ? `${words.plates}: ${c.friends.map((f, k) => `${f.name} ${String(c.counts[k] ?? 0)}`).join(", ")}`
              : `${words.cake}: ${c.parts.map((p) => c.friends[p.who]?.name ?? "").join(", ")}`;
          return (
            <div key={c.id} className={`fs-card${slip ? " fs-bad" : ""}`} role="group" aria-label={`${words.card} ${String(i + 1)}`}>
              <span className="fs-no" aria-hidden="true">
                {i + 1}
              </span>
              <div className="fs-pic" role="img" aria-label={label}>
                {c.type === "plates" ? (
                  <div className="fs-plates" aria-hidden="true">
                    {c.friends.map((f, k) => {
                      const have = c.counts[k] ?? 0;
                      return (
                        <div key={k} className="fs-friend">
                          <span className="fs-face">{f.icon}</span>
                          <div className={`fs-plate${scatter ? " fs-scat" : ""}`}>
                            <span className="fs-items">
                              {Array.from({ length: have }, (_, n) => (
                                <span key={n}>{c.icon}</span>
                              ))}
                            </span>
                            {numbers ? <span className="fs-badge">{have}</span> : null}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <CakePicture card={c} />
                )}
                {said !== undefined ? (
                  <span className={`fs-seal ${said ? "fs-yes" : "fs-no2"}`} aria-hidden="true">
                    {said ? "✓" : "✗"}
                  </span>
                ) : null}
              </div>
              <div className="fs-btns">
                <button type="button" className="fs-b fs-fairbtn" aria-pressed={said === true} aria-label={`${words.card} ${String(i + 1)}: ${words.fair}`} disabled={locked} onClick={() => stamp(c.id, true, i + 1)}>
                  <span aria-hidden="true">✓ {words.fair}</span>
                </button>
                <button type="button" className="fs-b fs-notbtn" aria-pressed={said === false} aria-label={`${words.card} ${String(i + 1)}: ${words.notFair}`} disabled={locked} onClick={() => stamp(c.id, false, i + 1)}>
                  <span aria-hidden="true">✗ {words.notFair}</span>
                </button>
              </div>
              {slip ? <p className="fs-look">{words.look}</p> : null}
            </div>
          );
        })}
      </div>
      <button type="button" className="fs-check fg-go" disabled={locked || !done} onClick={check}>
        {words.check}
      </button>
      {region}
    </GameShell>
  );
}
