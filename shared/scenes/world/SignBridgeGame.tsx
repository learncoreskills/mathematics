import { useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { SignBridgeGame as BridgeData } from "./types.js";

const CSS = `
.fg--w-signbridge .sb-story{width:min(94vw,440px);box-sizing:border-box;padding:.5rem;border:4px solid var(--c1);border-radius:20px;background:#fff6df;color:#1d1208}
.fg--w-signbridge .sb-line{margin:0 0 .3rem;font-size:1.1rem;font-weight:800;text-align:center}
.fg--w-signbridge .sb-stage{display:flex;justify-content:center;align-items:center;gap:6px;min-height:96px;overflow:hidden;border-radius:14px;background:linear-gradient(#bfe9ff 45%,#f7dfa5 45%)}
.fg--w-signbridge .sb-stage[data-side="left"]{flex-direction:row-reverse}
.fg--w-signbridge .sb-group,.fg--w-signbridge .sb-movers{display:flex;flex-wrap:wrap;justify-content:center;align-content:center;gap:2px;width:122px;font-size:2rem;line-height:1.1}
.fg--w-signbridge .sb-leaf{position:relative;z-index:2;display:flex;align-items:center;justify-content:center;width:122px;height:84px;border-radius:60% 8px;background:#2f7d3a;font-size:3rem}
.fg--w-signbridge .sb-movers{position:relative;z-index:1;animation:2s ease-in-out both;animation-delay:var(--wait)}
.fg--w-signbridge [data-side="right"] .sb-movers{--out:1}
.fg--w-signbridge [data-side="left"] .sb-movers{--out:-1}
.fg--w-signbridge .sb-seen-join{animation-name:sb-seen-join}
.fg--w-signbridge .sb-seen-leave{animation-name:sb-seen-leave}
.fg--w-signbridge .sb-hid-join{animation-name:sb-hid-join}
.fg--w-signbridge .sb-hid-leave{animation-name:sb-hid-leave}
.fg--w-signbridge .sb-arrow{display:none;width:100%;text-align:center;font-weight:800}
@keyframes sb-seen-join{0%{transform:translateX(calc(var(--out) * 110px));opacity:0}15%{opacity:1}100%{transform:none;opacity:1}}
@keyframes sb-seen-leave{0%,20%{transform:none;opacity:1}100%{transform:translateX(calc(var(--out) * 75px));opacity:.3}}
@keyframes sb-hid-join{0%{transform:translateX(calc(var(--out) * 60px));opacity:0}20%,60%{opacity:1}100%{transform:translateX(calc(var(--out) * -128px));opacity:0}}
@keyframes sb-hid-leave{0%{transform:translateX(calc(var(--out) * -128px));opacity:0}30%,75%{opacity:1}100%{transform:translateX(calc(var(--out) * 60px));opacity:0}}
@media (prefers-reduced-motion:reduce){.fg--w-signbridge .sb-movers{animation:none}.fg--w-signbridge .sb-arrow{display:block}}
.fg--w-signbridge .sb-bridge{display:flex;justify-content:center;align-items:center;gap:6px;width:min(94vw,440px);box-sizing:border-box;padding:.6rem;border-radius:16px;background:linear-gradient(#8fd3f4,#3d9fd6)}
.fg--w-signbridge .sb-post{width:44px;height:56px;border-radius:8px;background:#6b4423}
.fg--w-signbridge .sb-gap{display:flex;align-items:center;justify-content:center;width:96px;height:64px;padding:0;border:4px dashed #fff;border-radius:12px;background:rgba(255,255,255,.25);color:#1d1208;font-size:2.6rem;font-weight:800;cursor:pointer}
.fg--w-signbridge .sb-gap[data-full="true"],.fg--w-signbridge .sb-plank{border:4px solid #6b4423;background:repeating-linear-gradient(#e0ab73 0 18px,#c89058 18px 22px)}
.fg--w-signbridge .sb-row{display:flex;flex-wrap:wrap;justify-content:center;gap:14px}
.fg--w-signbridge .sb-plank{width:104px;height:64px;padding:0;border-radius:12px;color:#1d1208;font-size:2.6rem;font-weight:800;cursor:grab;touch-action:none;position:relative;z-index:3}
.fg--w-signbridge .sb-soft{min-height:48px;padding:.3rem 1.1rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
.fg--w-signbridge button:disabled{cursor:default}
.fg--w-signbridge .fg-go:disabled{opacity:.55}
.fg--w-signbridge .sb-say{margin:0;font-weight:800;color:var(--ink);text-align:center}
`;

const SIGNS = { p: "+", m: "−" } as const;
type Sign = keyof typeof SIGNS;

/** Reads the story aloud; silent where the browser has no speech. */
function speak(text: string, lang: string): void {
  if (typeof window.speechSynthesis === "undefined" || typeof window.SpeechSynthesisUtterance === "undefined") return;
  const line = new window.SpeechSynthesisUtterance(text);
  line.lang = lang;
  line.rate = 0.85;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(line);
}

/** Plus or Minus Bridge: watch friends come or go, then drag (or tap) a plus or minus plank into each gap. */
export function SignBridgeGame({ scene, outcome, onAnswer }: SceneRendererProps<BridgeData>) {
  useGameStyles("w-signbridge", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { hidden, icon, start, opening, events, words, skin, ui } = scene;
  const [planks, setPlanks] = useState<(Sign | undefined)[]>(() => events.map(() => undefined));
  const [run, setRun] = useState(0);
  const gaps = useRef<(HTMLButtonElement | null)[]>([]);
  const from = useRef<{ x: number; y: number } | undefined>(undefined);
  const dragged = useRef(false);
  const full = planks.every((p) => p !== undefined);
  const nameOf = (s: Sign): string => (s === "p" ? words.plus : words.minus);
  const line = (text: string, n: number): string => text.replace("#", String(n));
  const story = [line(opening, start), ...events.map((e) => line(e.text, e.moved))];

  /** Puts a plank in gap `at`, or in the first empty one (a single gap is simply swapped). */
  const place = (s: Sign, at?: number): void => {
    if (locked) return;
    const free = planks.indexOf(undefined);
    const i = at ?? (free >= 0 ? free : planks.length === 1 ? 0 : -1);
    if (i < 0) return;
    setPlanks(planks.map((p, j) => (j === i ? s : p)));
    announce(`${words.gap} ${String(i + 1)}: ${nameOf(s)}`);
  };

  const down = (e: ReactPointerEvent<HTMLButtonElement>): void => {
    dragged.current = false;
    from.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const move = (e: ReactPointerEvent<HTMLButtonElement>): void => {
    const f = from.current;
    if (f === undefined || locked) return;
    e.currentTarget.style.transform = `translate(${String(e.clientX - f.x)}px, ${String(e.clientY - f.y)}px)`;
  };
  const drop = (e: ReactPointerEvent<HTMLButtonElement>): void => {
    from.current = undefined;
    e.currentTarget.style.transform = "";
  };
  const up = (s: Sign) => (e: ReactPointerEvent<HTMLButtonElement>) => {
    const f = from.current;
    drop(e);
    // A tap is left to the click handler.
    if (f === undefined || Math.hypot(e.clientX - f.x, e.clientY - f.y) < 8) return;
    dragged.current = true;
    const at = gaps.current.findIndex((g) => {
      const box = g?.getBoundingClientRect();
      return box !== undefined && e.clientX >= box.left && e.clientX <= box.right && e.clientY >= box.top && e.clientY <= box.bottom;
    });
    if (at >= 0) place(s, at);
  };

  let total = start;
  for (const e of events) total += e.dir === "join" ? e.moved : -e.moved;
  const sentence = `${String(start)} ${events.map((e) => `${e.dir === "join" ? "+" : "−"} ${String(e.moved)}`).join(" ")} = ${String(total)}`;
  const icons = (n: number) => Array.from({ length: n }, (_, i) => <span key={i}>{icon}</span>);

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-signbridge">
      {events.map((e, i) => (
        <div key={`${String(run)}-${String(i)}`} className="sb-story" role="group" aria-label={`${words.story} ${String(i + 1)}`}>
          <p className="sb-line">{i === 0 ? `${story[0]!} ${story[1]!}` : story[i + 1]}</p>
          <div className="sb-stage" data-side={e.side} aria-hidden="true">
            {hidden ? (
              <span className="sb-leaf" title={words.leaf}>
                🌿
              </span>
            ) : (
              // The group that stays put: those already there, without the ones about to leave.
              <span className="sb-group">{icons(e.dir === "join" ? start : start - e.moved)}</span>
            )}
            <span className={`sb-movers sb-${hidden ? "hid" : "seen"}-${e.dir}`} style={{ "--wait": `${String(0.4 + i * 2.4)}s` } as CSSProperties}>
              <span className="sb-arrow">{(e.dir === "join") === (e.side === "right") ? "⬅" : "➡"}</span>
              {icons(e.moved)}
            </span>
          </div>
        </div>
      ))}
      <div className="sb-row">
        <button type="button" className="sb-soft" onClick={() => setRun(run + 1)}>
          {"🔁 "}
          {words.replay}
        </button>
        <button type="button" className="sb-soft" onClick={() => speak(story.join(" "), words.lang)}>
          {"🔊 "}
          {words.hear}
        </button>
      </div>
      <div className="sb-bridge">
        <span className="sb-post" aria-hidden="true" />
        {planks.map((p, i) => (
          <button
            key={i}
            ref={(el) => {
              gaps.current[i] = el;
            }}
            type="button"
            className="sb-gap"
            data-full={p !== undefined}
            disabled={locked}
            aria-label={`${words.gap} ${String(i + 1)}: ${p === undefined ? words.empty : `${nameOf(p)}. ${words.remove}`}`}
            onClick={() => setPlanks(planks.map((q, j) => (j === i ? undefined : q)))}
          >
            <span aria-hidden="true">{p === undefined ? (events.length > 1 ? i + 1 : "?") : SIGNS[p]}</span>
          </button>
        ))}
        <span className="sb-post" aria-hidden="true" />
      </div>
      {outcome === "correct" ? <p className="sb-say">{sentence}</p> : <p className="sb-say">{words.how}</p>}
      <div className="sb-row">
        {(["p", "m"] as const).map((s) => (
          <button
            key={s}
            type="button"
            className="sb-plank"
            aria-label={nameOf(s)}
            disabled={locked}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up(s)}
            onPointerCancel={drop}
            onClick={() => {
              if (dragged.current) dragged.current = false;
              else place(s);
            }}
          >
            <span aria-hidden="true">{SIGNS[s]}</span>
          </button>
        ))}
      </div>
      <button type="button" className="fg-go" disabled={locked || !full} onClick={() => send(planks.join(""))}>
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
