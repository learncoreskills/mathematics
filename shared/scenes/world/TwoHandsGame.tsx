import { useState, type CSSProperties } from "react";
import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { judgeHands, type HandWay } from "../../world-games/twohands.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { TwoHandsGame as TwoHandsData } from "./types.js";

const CSS = `
.fg--w-twohands .th-leaf{display:grid;justify-items:center;gap:4px;min-width:9rem;padding:8px 22px;border-radius:50% 50% 50% 50%/45% 45% 45% 45%;border:4px solid #3f8f4a;background:#bfe6a3;color:var(--ink);font-size:2.4rem;font-weight:900;line-height:1.1}
.fg--w-twohands .th-dots{display:grid;grid-template-columns:repeat(5,14px);gap:4px}
.fg--w-twohands .th-dot{width:14px;height:14px;border-radius:50%;background:#2f5d3a}
.fg--w-twohands .th-creek{display:flex;flex-wrap:wrap;justify-content:center;gap:14px;width:min(96vw,560px);padding:10px 4px;border-radius:22px;background:#cfeefc;border:4px solid var(--c1)}
.fg--w-twohands .th-hand{display:grid;justify-items:center;align-content:end;gap:0;margin:0;padding:0;border:0}
.fg--w-twohands .th-name{color:var(--ink);font-weight:800}
.fg--w-twohands .th-fingers{display:flex;align-items:flex-end;gap:3px;height:112px}
.fg--w-twohands .th-finger{width:48px;height:48px;padding:0;border-radius:24px 24px 6px 6px;border:4px solid #a8653a;background:#e9b48c;cursor:pointer}
.fg--w-twohands .th-finger[aria-pressed="true"]{height:var(--up);background:#ffd9b8;box-shadow:inset 0 14px 0 #fff3e6}
.fg--w-twohands .th-finger:disabled{cursor:default}
.fg--w-twohands .th-palm{width:252px;height:46px;border-radius:8px 8px 44px 44px;border:4px solid #a8653a;background:#ffd9b8}
.fg--w-twohands .th-mitten{display:grid;place-items:center;width:130px;height:130px;border-radius:60px 60px 26px 26px;border:6px solid #8d2f2f;background:#e2645a;color:#fff;font-size:3rem;font-weight:900}
.fg--w-twohands .th-count{min-height:2.2rem;color:var(--ink);font-size:1.8rem;font-weight:900}
.fg--w-twohands .th-btn{min-height:50px;min-width:50px;padding:0 1.2rem;border-radius:999px;border:4px solid var(--c1);background:#fff;color:var(--ink);font-size:1.3rem;font-weight:800;cursor:pointer}
.fg--w-twohands .th-btn:disabled{opacity:.45;cursor:default}
.fg--w-twohands .th-row{display:flex;flex-wrap:wrap;justify-content:center;gap:10px}
.fg--w-twohands .th-list{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;margin:0;padding:0;list-style:none}
.fg--w-twohands .th-list li{min-width:5.5rem;padding:4px 12px;border-radius:999px;border:3px solid #6d7b86;background:#e4e9ec;color:var(--ink);font-size:1.4rem;font-weight:900;text-align:center}
.fg--w-twohands .th-how{margin:0;color:var(--ink);font-weight:800;text-align:center}
`;

/** Finger heights from left to right for the left hand (little finger first, thumb last); the right hand is mirrored. */
const HEIGHTS = [72, 92, 108, 96, 68];
/** The list never grows past this: there are at most 5 different ways. */
const MOST = 8;

/** Two Hands: show a number with fingers on two hands, keep the way, then find a new one. */
export function TwoHandsGame({ scene, outcome, onAnswer }: SceneRendererProps<TwoHandsData>) {
  useGameStyles("w-twohands", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { whole, want, ordered, every, look, words, skin, ui } = scene;
  /** Raised fingers, hand by hand, left to right. */
  const [up, setUp] = useState<boolean[][]>([Array<boolean>(5).fill(false), Array<boolean>(5).fill(false)]);
  const [mittens, setMittens] = useState<[number, number]>([0, 0]);
  const [kept, setKept] = useState<HandWay[]>([]);

  const shown: HandWay = look === "mittens" ? mittens : [up[0]!.filter(Boolean).length, up[1]!.filter(Boolean).length];
  const full = kept.length >= (every ? MOST : want);

  const flip = (hand: number, finger: number) => setUp(up.map((h, i) => (i === hand ? h.map((v, k) => (k === finger ? !v : v)) : h)));
  const step = (hand: number, by: number) =>
    setMittens(mittens.map((n, i) => (i === hand ? Math.min(5, Math.max(0, n + by)) : n)) as [number, number]);
  const keep = () => {
    if (full) return;
    setKept([...kept, shown]);
    announce(`${words.way} ${String(kept.length + 1)}: ${String(shown[0])} ${words.and} ${String(shown[1])}`);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-twohands">
      <div className="th-leaf" role="img" aria-label={`${words.sign}: ${String(whole)}`}>
        <span aria-hidden="true">🐸 {whole}</span>
        {look === "counted" && (
          <span className="th-dots" aria-hidden="true">
            {Array.from({ length: whole }, (_, i) => (
              <span key={i} className="th-dot" />
            ))}
          </span>
        )}
      </div>
      <div className="th-creek">
        {([0, 1] as const).map((hand) => {
          const name = hand === 0 ? words.left : words.right;
          return (
            <fieldset key={hand} className="th-hand" aria-label={name}>
              <span className="th-name" aria-hidden="true">
                {name}
              </span>
              {look === "mittens" ? (
                <>
                  <span className="th-mitten" role="status" aria-label={`${name}, ${words.mitten}: ${String(mittens[hand])}`}>
                    {mittens[hand]}
                  </span>
                  <span className="th-row">
                    <button type="button" className="th-btn" aria-label={`${name}: ${words.less}`} disabled={locked || mittens[hand] === 0} onClick={() => step(hand, -1)}>
                      −
                    </button>
                    <button type="button" className="th-btn" aria-label={`${name}: ${words.more}`} disabled={locked || mittens[hand] === 5} onClick={() => step(hand, 1)}>
                      +
                    </button>
                  </span>
                </>
              ) : (
                <>
                  <span className="th-fingers">
                    {up[hand]!.map((raised, k) => (
                      <button
                        key={k}
                        type="button"
                        className="th-finger"
                        style={{ "--up": `${String(HEIGHTS[hand === 0 ? k : 4 - k])}px` } as CSSProperties}
                        aria-label={`${name}: ${words.finger} ${String(k + 1)}`}
                        aria-pressed={raised}
                        disabled={locked}
                        onClick={() => flip(hand, k)}
                      />
                    ))}
                  </span>
                  <span className="th-palm" aria-hidden="true" />
                  {look === "counted" && (
                    <span className="th-count">{shown[hand]}</span>
                  )}
                </>
              )}
            </fieldset>
          );
        })}
      </div>
      <button type="button" className="th-btn" disabled={locked || full} onClick={keep}>
        {words.keep}
      </button>
      <ul className="th-list" aria-label={words.kept}>
        {Array.from({ length: every ? kept.length : want }, (_, i) => {
          const way = kept[i];
          return <li key={i}>{way ? `${String(way[0])} + ${String(way[1])}` : "…"}</li>;
        })}
      </ul>
      <p className="th-how">{words.how}</p>
      <div className="th-row">
        <button type="button" className="th-btn" disabled={locked || kept.length === 0} onClick={() => setKept(kept.slice(0, -1))}>
          {ui["undo"]}
        </button>
        <button type="button" className="fg-go" disabled={locked} onClick={() => send(judgeHands(whole, want, ordered, every, kept))}>
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
