import { useRef, useState, type PointerEvent as ReactPointerEvent } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { CoconutRaftGame as RaftData } from "./types.js";

const CSS = `
.fg--w-raft .cr-sea{width:min(94vw,540px);display:flex;flex-direction:column;align-items:center;gap:.8rem;padding:.8rem;border-radius:20px;border:4px solid var(--c1);background:linear-gradient(#8fd3f4,#4fb3e8)}
.fg--w-raft .cr-islands{display:flex;justify-content:center;align-items:stretch;gap:.8rem;width:100%}
.fg--w-raft .cr-island{flex:1;max-width:250px;display:flex;flex-direction:column;align-items:center;justify-content:space-between;gap:.4rem;padding:.6rem;border-radius:40% 40% 24px 24px;background:#f7dfa5}
.fg--w-raft .cr-pile{display:flex;flex-wrap:wrap;justify-content:center;align-content:center;gap:.2rem;min-height:84px;touch-action:none;cursor:grab}
.fg--w-raft .cr-nut{font-size:2rem;line-height:1.1;animation:fg-pop .3s ease}
.fg--w-raft .cr-flag{margin:0;min-width:48px;padding:.1rem .6rem;border-radius:10px;border:3px solid var(--c1);background:#fff;color:var(--ink);font-size:1.6rem;font-weight:800;text-align:center}
.fg--w-raft .cr-raft{width:100%;box-sizing:border-box;min-height:128px;display:flex;flex-wrap:wrap;justify-content:center;align-items:center;align-content:center;gap:.4rem;padding:.6rem;border-radius:16px;border:4px solid #6b4423;background:repeating-linear-gradient(#c89058 0 22px,#a97442 22px 26px)}
.fg--w-raft .cr-bunch{display:flex;flex-wrap:wrap;justify-content:center;gap:.3rem;max-width:45%}
.fg--w-raft .cr-bunch+.cr-bunch{margin-left:1.6rem}
.fg--w-raft .cr-mark{width:48px;height:48px;padding:0;border-radius:50%;border:3px solid transparent;background:none;font-size:2rem;cursor:pointer;animation:fg-pop .3s ease}
.fg--w-raft .cr-mark[aria-pressed="true"]{border-color:var(--ink);background:#fff}
.fg--w-raft .cr-hold{font-size:4.5rem;line-height:1}
.fg--w-raft .cr-row{display:flex;flex-wrap:wrap;justify-content:center;gap:.5rem;width:min(94vw,340px)}
.fg--w-raft .cr-num{width:56px;height:56px;border-radius:16px;border:3px solid var(--c1);background:#fff;color:var(--ink);font-size:1.5rem;font-weight:800;cursor:pointer}
.fg--w-raft .cr-num[aria-pressed="true"]{background:var(--c2);box-shadow:inset 0 0 0 3px var(--ink)}
.fg--w-raft .cr-num:disabled{opacity:.6;cursor:default}
.fg--w-raft .cr-how{margin:0;font-weight:800;color:var(--ink);text-align:center}
.fg--w-raft .cr-soft{min-height:48px;padding:.3rem 1.2rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
`;

/** Reads the story aloud, naming the coconuts the text only draws; silent where the browser has no speech. */
function speak(text: string, lang: string, nut: string, nuts: string): void {
  if (typeof window.speechSynthesis === "undefined" || typeof window.SpeechSynthesisUtterance === "undefined") return;
  const said = text.replace(/(\d+) 🥥/gu, (_, n: string) => `${n} ${n === "1" ? nut : nuts}`);
  const line = new window.SpeechSynthesisUtterance(said.replace(/\p{Extended_Pictographic}/gu, ""));
  line.lang = lang;
  line.rate = 0.85;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(line);
}

/** Two Islands, One Pile: push (tap or drag) each island's whole pile onto the raft, then tap how many it carries. */
export function CoconutRaftGame({ scene, outcome, onAnswer }: SceneRendererProps<RaftData>) {
  useGameStyles("w-raft", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { islands, stage, max, words, skin, ui, ariaLabel } = scene;
  /** Islands already pushed, in the order they were pushed. */
  const [pushed, setPushed] = useState<number[]>([]);
  const [total, setTotal] = useState<number>();
  /** Raft coconuts the child has touched while counting. */
  const [marked, setMarked] = useState<string[]>([]);
  const raft = useRef<HTMLDivElement>(null);
  const from = useRef<{ x: number; y: number } | undefined>(undefined);
  const loaded = pushed.length === islands.length;
  const closed = stage === "hold" && outcome === "pending";

  const push = (i: number): void => {
    if (locked || pushed.includes(i)) return;
    setPushed((now) => (now.includes(i) ? now : [...now, i]));
    announce(`${i === 0 ? words.island1 : words.island2}: ${stage === "hold" ? words.hold : words.raft}`);
  };

  const down = (e: ReactPointerEvent<HTMLDivElement>): void => {
    from.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const move = (e: ReactPointerEvent<HTMLDivElement>): void => {
    const f = from.current;
    if (f === undefined || locked) return;
    e.currentTarget.style.transform = `translate(${String(e.clientX - f.x)}px, ${String(e.clientY - f.y)}px)`;
  };
  const up = (i: number) => (e: ReactPointerEvent<HTMLDivElement>) => {
    const f = from.current;
    from.current = undefined;
    e.currentTarget.style.transform = "";
    if (f === undefined) return;
    const box = raft.current?.getBoundingClientRect();
    const onBox =
      box !== undefined && e.clientX >= box.left && e.clientX <= box.right && e.clientY >= box.top && e.clientY <= box.bottom;
    // A tap on the pile pushes it too.
    if (onBox || Math.hypot(e.clientX - f.x, e.clientY - f.y) < 8) push(i);
  };

  const bunches = pushed.map((i) => ({ key: String(i), n: islands[i]! }));
  const nut = (id: string) => (
    <button
      key={id}
      type="button"
      className="cr-mark"
      disabled={locked}
      aria-label={words.nut}
      aria-pressed={marked.includes(id)}
      onClick={() => setMarked((now) => (now.includes(id) ? now.filter((m) => m !== id) : [...now, id]))}
    >
      <span aria-hidden="true">🥥</span>
    </button>
  );
  const nutsOf = (b: { key: string; n: number }) => Array.from({ length: b.n }, (_, j) => nut(`${b.key}-${String(j)}`));
  const flag = (n: number) => (
    <p className="cr-flag" aria-label={`${words.flag} ${String(n)}`} role="img">
      {n}
    </p>
  );

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-raft">
      <button type="button" className="cr-soft" onClick={() => speak(ariaLabel ?? "", words.lang, words.nut, words.nuts)}>
        {"🔊 "}
        {words.hear}
      </button>
      <p className="cr-how">{words.how}</p>
      <div className="cr-sea">
        <div className="cr-islands">
          {islands.map((n, i) => (
            <div key={i} className="cr-island" role="group" aria-label={i === 0 ? words.island1 : words.island2}>
              {stage === "hold" ? flag(n) : null}
              <div className="cr-pile" onPointerDown={down} onPointerMove={move} onPointerUp={up(i)} onPointerCancel={(e) => {
                from.current = undefined;
                e.currentTarget.style.transform = "";
              }}>
                {pushed.includes(i) ? null : closed ? (
                  // The last tier: the pile is in a basket, so only its flag says how many.
                  <span className="cr-hold" aria-hidden="true">
                    🧺
                  </span>
                ) : (
                  Array.from({ length: n }, (_, j) => (
                      <span key={j} className="cr-nut" role="img" aria-label={words.nut}>
                        🥥
                      </span>
                    ))
                )}
              </div>
              <button
                type="button"
                className="cr-soft"
                disabled={locked || pushed.includes(i)}
                aria-label={i === 0 ? words.push1 : words.push2}
                onClick={() => push(i)}
              >
                {"⬇️ "}
                {words.push}
              </button>
            </div>
          ))}
        </div>
        <div className="cr-raft" ref={raft} role="group" aria-label={closed ? words.hold : words.raft}>
          {closed ? (
            <span className="cr-hold" role="img" aria-label={words.hold}>
              📦
            </span>
          ) : stage === "bunches" ? (
            bunches.map((b) => (
              <div key={b.key} className="cr-bunch">
                {nutsOf(b)}
              </div>
            ))
          ) : (
            bunches.flatMap(nutsOf)
          )}
        </div>
      </div>
      <p className="cr-how">{words.count}</p>
      <div className="cr-row" role="group" aria-label={words.count}>
        {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
          <button key={n} type="button" className="cr-num" disabled={locked || !loaded} aria-pressed={total === n} onClick={() => setTotal(n)}>
            {n}
          </button>
        ))}
      </div>
      <button type="button" className="fg-go" disabled={locked || !loaded || total === undefined} onClick={() => send(String(total))}>
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
