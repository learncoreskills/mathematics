import { useState } from "react";

import { type SceneRendererProps } from "@learncoreskills/activity-ui";

import { Frac, GameShell, useGameStyles, useSubmit } from "./GameShell.js";
import { wedge } from "./geometry.js";
import type { CakeDuelGame as Data, Frac as FracData } from "./types.js";

const CSS = `
.fg--cake-duel .cd-ring{display:flex;gap:.8rem;flex-wrap:wrap;justify-content:center;align-items:center}
.fg--cake-duel .cd-cake{display:flex;flex-direction:column;align-items:center;gap:.3rem;border:4px solid transparent;border-radius:20px;background:#fff;padding:.5rem .7rem;font:inherit;color:var(--ink);cursor:pointer;box-shadow:0 6px 0 rgba(0,0,0,.14);transition:transform .18s,border-color .18s;animation:cd-wobble 3s ease-in-out infinite}
.fg--cake-duel .cd-cake:nth-child(3){animation-delay:-1.5s}
.fg--cake-duel .cd-cake:hover:not(:disabled){transform:translateY(-6px) scale(1.04);border-color:var(--c1)}
.fg--cake-duel .cd-cake:disabled{cursor:default}
.fg--cake-duel .cd-cake.win{border-color:#2fa84f;background:#e6f9e8;animation:fg-pop .5s ease}
.fg--cake-duel .cd-cake svg{width:min(34vw,150px);height:auto}
.fg--cake-duel .cd-cake .rest{fill:#fff1d6;stroke:#fff;stroke-width:3}
.fg--cake-duel .cd-cake .got{fill:var(--c1);stroke:#fff;stroke-width:3}
.fg--cake-duel .cd-cake .rim{fill:none;stroke:#d98c3f;stroke-width:7}
.fg--cake-duel .cd-lbl{font-size:1.5rem}
.fg--cake-duel .cd-vs{font-weight:900;font-size:1.2rem;opacity:.6}
.fg--cake-duel .cd-eq{min-height:52px;min-width:52px;border-radius:50%;border:4px solid var(--c1);background:#fff;font-size:1.6rem;font-weight:900;cursor:pointer;color:var(--ink);box-shadow:0 5px 0 rgba(0,0,0,.14)}
.fg--cake-duel .cd-eq:hover:not(:disabled){background:var(--c1);color:#fff}
.fg--cake-duel .cd-crown{position:absolute;margin-top:-34px;font-size:1.8rem;animation:fg-pop .5s ease}
@keyframes cd-wobble{50%{transform:rotate(-1.4deg) translateY(-2px)}}
`;

function Cake({ f, label }: { f: FracData; label: string }) {
  return (
    <>
      <svg viewBox="0 0 200 200" role="img" aria-label={label}>
        {Array.from({ length: f.d }, (_, i) => (
          <path key={i} className={i < f.n ? "got" : "rest"} d={wedge(i / f.d, (i + 1) / f.d)} />
        ))}
        <circle className="rim" cx="100" cy="100" r="92" />
      </svg>
      <span className="cd-lbl">
        <Frac n={f.n} d={f.d} />
      </span>
    </>
  );
}

/** Cake Duel: two cakes, tap the one with the bigger (or smaller) share. */
export function CakeDuelGame({ scene, outcome, onAnswer, correctAnswer }: SceneRendererProps<Data>) {
  useGameStyles("cake-duel", CSS);
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [picked, setPicked] = useState<string | null>(null);
  const { skin, ui, a, b } = scene;
  const reveal = outcome !== "pending";

  const choose = (id: string) => {
    if (locked) return;
    setPicked(id);
    send(id);
  };
  const cls = (id: string) => `cd-cake${reveal && (correctAnswer === id || (picked === id && outcome === "correct")) ? " win" : ""}`;

  return (
    <GameShell skin={skin} title={scene.ask === "bigger" ? (ui["bigger"] ?? "") : (ui["smaller"] ?? "")} outcome={outcome} game="cake-duel">
      <div className="cd-ring" role="group" aria-label={ui["title"]}>
        <button type="button" className={cls("a")} disabled={locked} aria-label={`${a.n}/${a.d}`} onClick={() => choose("a")}>
          <Cake f={a} label={`${a.n}/${a.d}`} />
        </button>
        {scene.allowEqual ? (
          <button type="button" className="cd-eq" disabled={locked} aria-label={ui["same"]} onClick={() => choose("eq")}>
            =
          </button>
        ) : (
          <span className="cd-vs" aria-hidden="true">
            VS
          </span>
        )}
        <button type="button" className={cls("b")} disabled={locked} aria-label={`${b.n}/${b.d}`} onClick={() => choose("b")}>
          <Cake f={b} label={`${b.n}/${b.d}`} />
        </button>
      </div>
    </GameShell>
  );
}
