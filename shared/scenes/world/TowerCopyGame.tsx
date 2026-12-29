import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { TowerCopyGame as TowerCopyData } from "./types.js";

const CSS = `
.fg--w-towercopy .tc-row{display:flex;flex-wrap:wrap;justify-content:center;align-items:flex-end;gap:1.5rem;width:100%}
.fg--w-towercopy .tc-side{display:flex;flex-direction:column;align-items:center;gap:.3rem}
.fg--w-towercopy .tc-name{margin:0;font-weight:800;color:var(--ink)}
.fg--w-towercopy .tc-floor{display:flex;align-items:flex-end;gap:.8rem;padding:0 .8rem;min-height:264px;border-bottom:10px solid #8a5a30;background:#fbf1e1;border-radius:14px 14px 4px 4px}
.fg--w-towercopy .tc-tower{display:flex;flex-direction:column-reverse;justify-content:flex-start;align-items:center;min-width:60px;line-height:0}
.fg--w-towercopy .tc-spot{min-height:48px;min-width:72px;padding:.2rem .5rem;border:3px solid transparent;border-radius:12px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
.fg--w-towercopy .tc-spot[aria-pressed="true"]{border-color:var(--ink);background:color-mix(in srgb,var(--c2) 35%,white)}
.fg--w-towercopy .tc-spots{display:flex;gap:.8rem}
.fg--w-towercopy .tc-bin{display:flex;flex-wrap:wrap;justify-content:center;gap:.6rem;padding:.5rem .8rem;border-radius:18px;background:color-mix(in srgb,var(--c2) 30%,white)}
.fg--w-towercopy .tc-pick{width:68px;height:60px;padding:0;display:grid;place-items:center;border:3px solid var(--c1);border-radius:14px;background:#fff;cursor:pointer}
.fg--w-towercopy .tc-btn{min-height:48px;padding:.3rem 1.2rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
`;

/** Each block has its own colour and its own white shape. */
const LOOK: Record<string, { fill: string; shape: string }> = {
  r: { fill: "#c92f26", shape: "M28 11a11 11 0 1 0 .01 0Z" },
  b: { fill: "#2157b8", shape: "M28 8 42 22 28 36 14 22Z" },
  y: { fill: "#a86b00", shape: "M28 8 32 18 43 18.5 34.5 25.5 37.500 36 28 30 18.500 36 21.500 25.5 13 18.5 24 18Z" },
  g: { fill: "#1f7a43", shape: "M28 9 43 35H13Z" },
  p: { fill: "#7a3fb0", shape: "M28 37C10 25 13 10 21 10c3 0 6 2 7 5 1-3 4-5 7-5 8 0 11 15-7 27Z" },
};

function Block({ id }: { id: string }) {
  const look = LOOK[id];
  if (look === undefined) return null;
  return (
    <svg width="56" height="44" viewBox="0 0 56 44" aria-hidden="true">
      <rect x="1" y="1" width="54" height="42" rx="6" fill={look.fill} stroke="#222" strokeWidth="2" />
      <path d={look.shape} fill="#fff" />
    </svg>
  );
}

/** Reads the request aloud for children who cannot read yet; silent where the browser has no speech. */
function speak(text: string, lang: string): void {
  if (typeof window.speechSynthesis === "undefined" || typeof window.SpeechSynthesisUtterance === "undefined") return;
  const line = new window.SpeechSynthesisUtterance(text);
  line.lang = lang;
  line.rate = 0.85;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(line);
}

/** Tower Twin: tap blocks to stack them, bottom first, until your tower matches Teddy's. */
export function TowerCopyGame({ scene, outcome, onAnswer }: SceneRendererProps<TowerCopyData>) {
  useGameStyles("w-towercopy", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { model, bin, spots, levels, words, skin, ui, ariaLabel } = scene;
  const [mine, setMine] = useState<string[][]>(() => model.map(() => []));
  const [spot, setSpot] = useState(0);
  const two = model.length > 1;
  const nameOf = (id: string): string => bin.find((b) => b.id === id)?.name ?? "";
  const say = (tower: number, level: number, id: string): string => `${spots[tower] ?? ""}, ${levels[level] ?? ""}: ${nameOf(id)}`;
  const height = mine[spot]?.length ?? 0;

  const stack = (id: string): void => {
    if (locked) return;
    if (height >= levels.length) {
      announce(words.full);
      return;
    }
    setMine((now) => now.map((t, i) => (i === spot ? [...t, id] : t)));
    announce(say(spot, height, id));
  };

  const takeOff = (): void => {
    if (locked || height === 0) return;
    announce(`${words.off}: ${say(spot, height - 1, mine[spot]![height - 1]!)}`);
    setMine((now) => now.map((t, i) => (i === spot ? t.slice(0, -1) : t)));
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-towercopy">
      <button type="button" className="tc-btn" onClick={() => speak(ariaLabel ?? "", words.lang)}>
        <span aria-hidden="true">🔊 </span>
        {words.hear}
      </button>
      <div className="tc-row">
        <div className="tc-side">
          <p className="tc-name">
            <span aria-hidden="true">🧸 </span>
            {words.model}
          </p>
          <div className="tc-floor" role="group" aria-label={words.model}>
            {model.map((tower, i) => (
              <div key={i} className="tc-tower">
                {tower.map((v, level) => (
                  <span key={level} role="img" aria-label={say(i, level, v)} data-block={v}>
                    <Block id={v} />
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
        <div className="tc-side">
          <p className="tc-name">{words.yours}</p>
          <div className="tc-floor" role="group" aria-label={words.yours}>
            {mine.map((tower, i) => (
              <div key={i} className="tc-tower">
                {tower.map((v, level) => (
                  <span key={level} role="img" aria-label={say(i, level, v)}>
                    <Block id={v} />
                  </span>
                ))}
              </div>
            ))}
          </div>
          {two && (
            <div className="tc-spots">
              {spots.map((name, i) => (
                <button key={i} type="button" className="tc-spot" aria-pressed={spot === i} disabled={locked} onClick={() => setSpot(i)}>
                  {name}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="tc-bin" role="group" aria-label={words.bin}>
        {bin.map((b) => (
          <button key={b.id} type="button" className="tc-pick" aria-label={b.name} disabled={locked} onClick={() => stack(b.id)}>
            <Block id={b.id} />
          </button>
        ))}
      </div>
      <button type="button" className="tc-btn" disabled={locked || height === 0} onClick={takeOff}>
        {words.off}
      </button>
      <button type="button" className="fg-go" disabled={locked || mine.every((t) => t.length === 0)} onClick={() => send(mine.map((t) => t.join("")).join("/"))}>
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
