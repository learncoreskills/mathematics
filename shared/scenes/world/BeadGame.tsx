import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { BeadPiece, BeadsGame as BeadsData } from "./types.js";

const CSS = `
.fg--w-beads .bd-string{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;row-gap:.5rem;width:min(94vw,480px);padding:.8rem .4rem;border-radius:20px;background:#fff;border:4px solid var(--c1)}
.fg--w-beads .bd-slot{width:48px;height:52px;display:grid;place-items:center;background:linear-gradient(#6b4a2b,#6b4a2b) center/100% 4px no-repeat}
.fg--w-beads .bd-empty{width:38px;height:38px;border-radius:50%;border:3px dashed #6b4a2b;background:#fff}
.fg--w-beads .bd-new{animation:fg-pop .3s ease}
.fg--w-beads .bd-bowl{display:flex;flex-wrap:wrap;gap:.8rem;justify-content:center;padding:.7rem 1rem;border-radius:16px 16px 60px 60px;background:color-mix(in srgb,var(--c1) 18%,white)}
.fg--w-beads .bd-pick{width:72px;height:72px;border-radius:50%;border:3px solid var(--c1);background:#fff;cursor:pointer;display:grid;place-items:center;box-shadow:0 5px 0 rgba(0,0,0,.2)}
.fg--w-beads .bd-pick:hover:not(:disabled){transform:translateY(-3px)}
.fg--w-beads .bd-pick:disabled{opacity:.5}
.fg--w-beads .bd-actions{display:flex;gap:.8rem;flex-wrap:wrap;justify-content:center}
.fg--w-beads .bd-undo{min-height:48px;padding:.3rem 1.2rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
`;

const FILL: Record<string, string> = { red: "#d8382e", blue: "#1f4fbf", yellow: "#ffd21f", green: "#2f9e44", purple: "#7b2fbf" };
const SIZE: Record<string, number> = { big: 46, mid: 40, small: 24 };
const PATHS: Record<string, string> = {
  square: "M7 7H33V33H7Z",
  star: "M20 2L25.3 13.2L37.5 14.8L28.6 23.3L30.9 35.4L20 29.5L9.1 35.4L11.4 23.3L2.5 14.8L14.7 13.2Z",
  heart: "M20 36C8 27 2 20 2 13C2 3 15 1 20 10C25 1 38 3 38 13C38 20 32 27 20 36Z",
};

function Bead({ bead }: { bead: BeadPiece }) {
  const size = SIZE[bead.size] ?? 40;
  const paint = { fill: FILL[bead.color], stroke: "#1b1b1b", strokeWidth: 2, strokeLinejoin: "round" as const };
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      {bead.shape === "round" ? <circle cx="20" cy="20" r="17" {...paint} /> : <path d={PATHS[bead.shape]} {...paint} />}
      <circle cx="20" cy="20" r="3" fill="#fff" stroke="#1b1b1b" />
    </svg>
  );
}

/** Bead string: tap beads in the bowl to thread the next ones, in order. */
export function BeadsGame({ scene, outcome, onAnswer }: SceneRendererProps<BeadsData>) {
  useGameStyles("w-beads", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [threaded, setThreaded] = useState<BeadPiece[]>([]);
  const { shown, bowl, slots, words, skin, ui } = scene;
  const full = threaded.length >= slots;
  const spots = Array.from({ length: slots - threaded.length }, (_, i) => i);
  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-beads">
      <ol className="bd-string" aria-label={words.string} style={{ listStyle: "none", margin: 0 }}>
        {[...shown, ...threaded].map((b, i) => (
          <li key={i} className={`bd-slot${i >= shown.length ? " bd-new" : ""}`} aria-label={b.name}>
            <Bead bead={b} />
          </li>
        ))}
        {spots.map((i) => (
          <li key={`spot-${i}`} className="bd-slot" aria-label={words.spot}>
            <span className="bd-empty" />
          </li>
        ))}
      </ol>
      <div className="bd-bowl" role="group" aria-label={words.bowl}>
        {bowl.map((b) => (
          <button
            key={b.id}
            type="button"
            className="bd-pick"
            disabled={locked || full}
            aria-label={b.name}
            onClick={() => {
              setThreaded([...threaded, b]);
              announce(b.name);
            }}
          >
            <Bead bead={b} />
          </button>
        ))}
      </div>
      <div className="bd-actions">
        <button type="button" className="bd-undo" disabled={locked || threaded.length === 0} onClick={() => setThreaded(threaded.slice(0, -1))}>
          {ui["undo"]}
        </button>
        <button type="button" className="fg-go" disabled={locked || !full} onClick={() => send(threaded.map((b) => b.id).join(","))}>
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
