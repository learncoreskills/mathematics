import { useEffect, useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import { GroupArt } from "./FireflyFlashGame.js";
import type { TenFlashGame as TenFlashData } from "./types.js";

const CSS = `
.fg--w-tenflash .tf-water{display:flex;align-items:center;justify-content:center;gap:4%;width:min(92vw,400px);height:150px;padding:.5rem;border-radius:22px;background:linear-gradient(#bfe6f5,#7cc3df);border:5px solid var(--c1)}
.fg--w-tenflash .tf-water svg{width:46%;height:100%;animation:fg-pop .15s ease}
.fg--w-tenflash .tf-covered{font-size:3.5rem}
.fg--w-tenflash .tf-shown{display:grid;grid-template-columns:repeat(5,48px);gap:4px;padding:6px;border-radius:12px;background:#8a5a2b}
.fg--w-tenflash .tf-shown span{display:flex;align-items:center;justify-content:center;height:48px;border-radius:8px;background:#fff6df}
.fg--w-tenflash .tf-frame{display:grid;grid-template-columns:repeat(5,minmax(48px,60px));justify-content:center;gap:5px;padding:7px;border-radius:14px;background:#8a5a2b}
.fg--w-tenflash .tf-space{display:flex;align-items:center;justify-content:center;min-height:56px;padding:0;border:0;border-radius:10px;background:#fff6df;cursor:pointer}
.fg--w-tenflash .tf-pebble{display:block;width:34px;height:30px;border-radius:50% 50% 48% 48%;background:radial-gradient(circle at 35% 30%,#8fa3c7,#34446b);animation:fg-pop .15s ease}
.fg--w-tenflash .tf-tools{display:flex;flex-wrap:wrap;justify-content:center;gap:.6rem}
.fg--w-tenflash .tf-tool{display:flex;align-items:center;gap:.5rem;min-height:56px;padding:.3rem 1.2rem;border:3px solid var(--c1);border-radius:999px;background:var(--c2);color:var(--ink);font-size:1.1rem;font-weight:800;cursor:pointer;box-shadow:0 5px 0 rgba(0,0,0,.2)}
.fg--w-tenflash .tf-sum{margin:0;font-size:1.8rem;font-weight:800;color:var(--ink);text-align:center}
.fg--w-tenflash .tf-space:disabled,.fg--w-tenflash .tf-tool:disabled{opacity:.55;cursor:default}
`;

const SPACES = Array.from({ length: 10 }, (_, i) => i);

/** Ten-Frame Rebuild: look for a moment, then put that many pebbles in the empty frame and press Done. */
export function TenFlashGame({ scene, outcome, onAnswer }: SceneRendererProps<TenFlashData>) {
  useGameStyles("w-tenflash", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [looks, setLooks] = useState(0);
  const [showing, setShowing] = useState(false);
  const [filled, setFilled] = useState<number[]>([]);
  const { groups, ms, five, words, skin, ui } = scene;
  // Once answered, the picture stays up so the child can compare it with their frame.
  const visible = showing || outcome !== "pending";
  const idle = locked || looks === 0;
  const total = groups.reduce((sum, g) => sum + g.cells.length, 0);

  useEffect(() => {
    if (!showing) return undefined;
    const timer = window.setTimeout(() => setShowing(false), ms);
    return () => window.clearTimeout(timer);
  }, [showing, ms]);

  const place = (next: number[]) => {
    setShowing(false);
    setFilled(next);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-tenflash">
      <div className="tf-water" role="img" aria-label={visible ? words.shown : words.hidden}>
        {!visible ? (
          <span className="tf-covered" aria-hidden="true">
            🍃
          </span>
        ) : (
          groups.map((group, i) =>
            group.kind === "frame" ? (
              <div key={i} className="tf-shown">
                {SPACES.map((space) => (
                  <span key={space}>{group.cells.includes(space) ? <i className="tf-pebble" /> : null}</span>
                ))}
              </div>
            ) : (
              <GroupArt key={i} group={{ kind: group.kind, n: group.n, cells: group.cells }} />
            ),
          )
        )}
      </div>
      <div className="tf-tools">
        <button
          type="button"
          className="tf-tool"
          aria-label={looks === 0 ? words.look : words.again}
          disabled={locked || showing}
          onClick={() => {
            // A new look starts a new frame, so the picture cannot be matched pebble by pebble.
            setFilled([]);
            setShowing(true);
            setLooks(looks + 1);
            announce(words.shown);
          }}
        >
          <span aria-hidden="true">👁️</span>
          {looks === 0 ? words.look : words.again}
        </button>
        {five ? (
          <button
            type="button"
            className="tf-tool"
            aria-label={words.row}
            disabled={idle || [0, 1, 2, 3, 4].every((s) => filled.includes(s))}
            onClick={() => place([...new Set([...filled, 0, 1, 2, 3, 4])])}
          >
            <span aria-hidden="true">+5</span>
            {words.row}
          </button>
        ) : null}
      </div>
      <div className="tf-frame" role="group" aria-label={words.frame}>
        {SPACES.map((space) => {
          const on = filled.includes(space);
          return (
            <button
              key={space}
              type="button"
              className="tf-space"
              aria-label={`${words.space} ${String(space + 1)}`}
              aria-pressed={on}
              disabled={idle}
              onClick={() => place(on ? filled.filter((s) => s !== space) : [...filled, space])}
            >
              {on ? <span className="tf-pebble" aria-hidden="true" /> : null}
            </button>
          );
        })}
      </div>
      {outcome === "correct" ? <p className="tf-sum">{total > 5 ? `5 ${words.and} ${String(total - 5)} = ${String(total)}` : total}</p> : null}
      <button
        type="button"
        className="fg-go"
        aria-label={words.done}
        disabled={idle || filled.length === 0}
        onClick={() => {
          setShowing(false);
          send(String(filled.length));
        }}
      >
        ✓ {words.done}
      </button>
      {region}
    </GameShell>
  );
}
