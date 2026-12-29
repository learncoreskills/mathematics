import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { FerryGame as FerryData } from "./types.js";

const CSS = `
.fg--w-ferry .fy-boat{box-sizing:border-box;width:min(96vw,380px);padding:10px;border-radius:16px 16px 60px 60px;background:var(--c1);display:flex;justify-content:center}
.fg--w-ferry .fy-seats{display:grid;grid-template-columns:repeat(5,52px);gap:6px;margin:0;padding:0;list-style:none}
.fg--w-ferry .fy-seat{box-sizing:border-box;height:52px;display:flex;align-items:center;justify-content:center;border-radius:10px;border:3px solid #6b4a2b;background:#fff;font-size:1.8rem}
.fg--w-ferry .fy-seat--new{border-color:var(--c2);background:#fff3b0}
.fg--w-ferry .fy-deck{display:grid;grid-template-columns:repeat(4,64px);grid-template-rows:repeat(3,44px);margin:0;padding:0;list-style:none;background:#f1d9a3;border-radius:12px}
.fg--w-ferry .fy-rider{display:flex;align-items:center;justify-content:center;font-size:1.8rem}
.fg--w-ferry .fy-flag{min-width:96px;padding:10px 16px;border-radius:12px;background:#fff;color:#1d1208;font-size:3rem;font-weight:900;text-align:center}
.fg--w-ferry .fy-zone{box-sizing:border-box;width:min(96vw,380px);min-height:64px;display:flex;flex-wrap:wrap;justify-content:center;align-content:center;gap:6px;padding:6px;border-radius:12px}
.fg--w-ferry .fy-ramp{border:3px dashed var(--c2);background:#fdf3dd}
.fg--w-ferry .fy-pier{background:#8a5a2b}
.fg--w-ferry .fy-friend,.fg--w-ferry .fy-num{width:52px;height:52px;padding:0;border-radius:12px;border:3px solid var(--c1);background:#fff;color:#1d1208;font-size:1.7rem;font-weight:800;cursor:pointer;touch-action:none}
.fg--w-ferry .fy-friend:disabled,.fg--w-ferry .fy-num:disabled{cursor:default}
.fg--w-ferry .fy-how,.fg--w-ferry .fy-full{margin:0;font-weight:700;color:var(--ink);text-align:center}
`;

const SEATS = 10;
const DECK = 12;

/** Fill the Ferry: gather exactly the friends that make 10 (drag or tap onto the ramp) and name how many, or just name it. */
export function FerryGame({ scene, outcome, onAnswer }: SceneRendererProps<FerryData>) {
  useGameStyles("w-ferry", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { mode, aboard, icon, deck, words, skin, ui } = scene;
  const [called, setCalled] = useState(0);
  // With the ramp: true once the right friends have boarded and the child is asked how many they called.
  const [naming, setNaming] = useState(false);
  const solved = outcome === "correct";
  // The full ten-frame shows the two parts, whatever the tier looked like before.
  const boarded = naming || solved;
  const partner = SEATS - aboard;

  const go = (): void => {
    if (called !== partner) {
      send(String(called));
      return;
    }
    setNaming(true);
    announce(words.ask);
  };
  const numbers = (label: string, pickNumber: (n: number) => void) => (
    <div className="fy-zone">
      {Array.from({ length: SEATS }, (_, i) => (
        <button key={i} type="button" className="fy-num" aria-label={`${label} ${String(i + 1)}`} disabled={locked} onClick={() => pickNumber(i + 1)}>
          {i + 1}
        </button>
      ))}
    </div>
  );

  const move = (by: 1 | -1): void => {
    if (locked) return;
    const next = Math.min(SEATS, Math.max(0, called + by));
    setCalled(next);
    announce(`${words.onRamp}: ${String(next)}`);
  };
  const drop = (x: number, y: number, zone: "ramp" | "pier"): void => {
    if (typeof document.elementFromPoint !== "function") return;
    const over = document.elementFromPoint(x, y)?.closest("[data-fy]")?.getAttribute("data-fy");
    if (over === zone) move(zone === "ramp" ? 1 : -1);
  };
  const friends = (count: number, label: string, to: "ramp" | "pier") =>
    Array.from({ length: count }, (_, i) => (
      <button
        key={i}
        type="button"
        className="fy-friend"
        aria-label={`${label} ${String(i + 1)}`}
        disabled={locked}
        onClick={() => move(to === "ramp" ? 1 : -1)}
        onPointerUp={(e) => drop(e.clientX, e.clientY, to)}
      >
        <span aria-hidden="true">{icon}</span>
      </button>
    ));

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-ferry">
      <div className="fy-boat" role="group" aria-label={words.ferry}>
        {mode === "seats" || boarded ? (
          <ol className="fy-seats">
            {Array.from({ length: SEATS }, (_, i) => {
              const full = i < aboard || boarded;
              return (
                <li key={i} className={`fy-seat${i >= aboard && boarded ? " fy-seat--new" : ""}`} aria-label={`${words.seat} ${String(i + 1)}: ${full ? words.taken : words.empty}`}>
                  <span aria-hidden="true">{full ? icon : ""}</span>
                </li>
              );
            })}
          </ol>
        ) : mode === "crowd" ? (
          <ul className="fy-deck">
            {Array.from({ length: DECK }, (_, i) =>
              deck.includes(i) ? (
                <li key={i} className="fy-rider" aria-label={words.rider}>
                  <span aria-hidden="true">{icon}</span>
                </li>
              ) : (
                <li key={i} aria-hidden="true" />
              ),
            )}
          </ul>
        ) : (
          <div className="fy-flag" role="img" aria-label={`${words.flag} ${String(aboard)}`}>
            {aboard}
          </div>
        )}
      </div>
      {solved ? (
        <p className="fy-full">{`${String(aboard)} ${words.and} ${String(partner)} ${words.make} ${words.full}`}</p>
      ) : (
        <p className="fy-how">{naming ? words.ask : words.how}</p>
      )}
      {solved ? null : mode === "flag" ? (
        numbers(words.call, (n) => send(String(n)))
      ) : naming ? (
        numbers(words.said, (n) => send(n === called ? String(n) : `n${String(n)}`))
      ) : (
        <>
          <div className="fy-zone fy-ramp" data-fy="ramp" role="group" aria-label={words.ramp}>
            {friends(called, words.onRamp, "pier")}
          </div>
          <div className="fy-zone fy-pier" data-fy="pier" role="group" aria-label={words.pier}>
            {friends(SEATS - called, words.friend, "ramp")}
          </div>
          <button type="button" className="fg-go" disabled={locked || called === 0} onClick={go}>
            {ui["go"]}
          </button>
        </>
      )}
      {region}
    </GameShell>
  );
}
