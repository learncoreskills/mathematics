import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { signSentence } from "../../world-games/signboard.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { SignboardGame as SignboardData } from "./types.js";

const CSS = `
.fg--w-signboard .sb-story{display:flex;justify-content:center;gap:10px;width:min(96vw,440px)}
.fg--w-signboard .sb-frame{flex:1 1 0;max-width:220px;display:flex;flex-direction:column;border:3px solid var(--c1);border-radius:14px;overflow:hidden;background:#fff;color:#1d1208;text-align:center}
.fg--w-signboard .sb-name{font-weight:800}
.fg--w-signboard .sb-sand{background:#f1d9a3;flex:1 1 auto;min-height:64px;display:flex;align-items:center;justify-content:center}
.fg--w-signboard .sb-water{background:#bfe4f2;min-height:64px;display:flex;flex-direction:column;align-items:center;justify-content:center}
.fg--w-signboard .sb-things{display:grid;grid-template-columns:repeat(5,auto);gap:2px;font-size:1.4rem;line-height:1.2}
.fg--w-signboard .sb-arrow{font-weight:900;font-size:1rem}
.fg--w-signboard .sb-sign{display:flex;justify-content:center;align-items:center;gap:6px;padding:10px;border-radius:14px;background:#8a5a2b}
.fg--w-signboard .sb-tiles{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;max-width:22rem}
.fg--w-signboard .sb-box,.fg--w-signboard .sb-tile,.fg--w-signboard .sb-printed{width:52px;height:52px;display:flex;align-items:center;justify-content:center;border-radius:12px;font-size:1.6rem;font-weight:800;color:#1d1208;box-sizing:border-box;padding:0}
.fg--w-signboard .sb-box{border:3px dashed #fff;background:#fdf3dd;cursor:pointer}
.fg--w-signboard .sb-box[aria-pressed="true"]{outline:4px solid var(--c2);outline-offset:1px}
.fg--w-signboard .sb-printed{width:32px;color:#fff}
.fg--w-signboard .sb-tile{border:3px solid var(--c1);background:#fff;cursor:pointer;touch-action:none}
.fg--w-signboard .sb-box:disabled,.fg--w-signboard .sb-tile:disabled{cursor:default}
.fg--w-signboard .sb-how{margin:0;font-weight:700;color:var(--ink);text-align:center}
.fg--w-signboard .sb-row{display:flex;gap:12px;justify-content:center}
`;

/** Pier Signboard: write the picture story's number sentence with tiles (tap, or drag onto a box), then check. */
export function SignboardGame({ scene, outcome, onAnswer }: SceneRendererProps<SignboardData>) {
  useGameStyles("w-signboard", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { mode, equals, join, a, b, icon, tiles, words, skin, ui } = scene;
  const [boxes, setBoxes] = useState<(string | undefined)[]>(() => Array.from({ length: equals ? 5 : 4 }, () => undefined));
  const [chosen, setChosen] = useState<number>();
  const [history, setHistory] = useState<number[]>([]);

  const put = (tile: string, at?: number): void => {
    const spot = at ?? chosen ?? boxes.indexOf(undefined);
    if (spot < 0) return;
    setBoxes(boxes.map((v, i) => (i === spot ? tile : v)));
    setHistory([...history.filter((i) => i !== spot), spot]);
    setChosen(undefined);
    announce(`${words.box} ${String(spot + 1)}: ${tile}`);
  };
  const empty = (spot: number): void => {
    setBoxes(boxes.map((v, i) => (i === spot ? undefined : v)));
    setHistory(history.filter((i) => i !== spot));
    setChosen(spot);
    announce(`${words.box} ${String(spot + 1)}: ${words.empty}`);
  };
  const undo = (): void => {
    const last = history[history.length - 1];
    if (last !== undefined) empty(last);
  };
  const drop = (tile: string, x: number, y: number): void => {
    if (typeof document.elementFromPoint !== "function") return;
    const spot = document.elementFromPoint(x, y)?.closest("[data-sb]")?.getAttribute("data-sb");
    if (spot !== null && spot !== undefined) put(tile, Number(spot));
  };
  const check = (): void => {
    const built = boxes.map((v) => v ?? "");
    if (!equals) built.splice(3, 0, "=");
    send(signSentence(built, { join, a, b }));
  };

  const onSand = join ? a : a - b;
  const things = (n: number) => (
    <span className="sb-things" aria-hidden="true">
      {Array.from({ length: n }, (_, i) => (
        <span key={i}>{icon}</span>
      ))}
    </span>
  );
  const moving = join ? words.come : words.go;
  const after = `${words.sand} ${String(onSand)} ${icon}. ${moving} ${String(b)} ${icon}.`;

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-signboard">
      <div className="sb-story" role="group" aria-label={words.story}>
        {mode === "frames" ? (
          <div className="sb-frame" role="img" aria-label={`${words.first}: ${words.sand} ${String(a)} ${icon}.`}>
            <span className="sb-name">{words.first}</span>
            <span className="sb-sand">{things(a)}</span>
            <span className="sb-water" />
          </div>
        ) : null}
        <div className="sb-frame" role="img" aria-label={mode === "frames" ? `${words.next}: ${after}` : after}>
          {mode === "frames" ? <span className="sb-name">{words.next}</span> : null}
          <span className="sb-sand">{things(onSand)}</span>
          <span className="sb-water">
            <span className="sb-arrow">
              {join ? "⬆" : "⬇"} {moving}
            </span>
            {things(b)}
          </span>
        </div>
      </div>
      <div className="sb-sign" role="group" aria-label={words.sign}>
        {boxes.map((v, i) => [
          !equals && i === 3 ? (
            <span key="eq" className="sb-printed">
              =
            </span>
          ) : null,
          <button
            key={i}
            type="button"
            className="sb-box"
            data-sb={i}
            aria-label={`${words.box} ${String(i + 1)}: ${v ?? words.empty}`}
            aria-pressed={chosen === i}
            disabled={locked}
            onClick={() => (v === undefined ? setChosen(i) : empty(i))}
          >
            {v ?? ""}
          </button>,
        ])}
      </div>
      <p className="sb-how">{words.how}</p>
      <div className="sb-tiles">
        {tiles.map((t) => (
          <button
            key={t}
            type="button"
            className="sb-tile"
            aria-label={`${words.tile} ${t}`}
            disabled={locked}
            onClick={() => put(t)}
            onPointerUp={(e) => drop(t, e.clientX, e.clientY)}
          >
            {t}
          </button>
        ))}
      </div>
      <div className="sb-row">
        <button type="button" className="fg-go" disabled={locked || history.length === 0} onClick={undo}>
          {ui["undo"]}
        </button>
        <button type="button" className="fg-go" disabled={locked || boxes.includes(undefined)} onClick={check}>
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
