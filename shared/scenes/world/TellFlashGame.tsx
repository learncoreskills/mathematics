import { useEffect, useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { TellFlashGame as TellFlashData } from "./types.js";

const CSS = `
.fg--w-tellflash .wf-tower{display:flex;flex-direction:column;gap:8px;padding:12px 10px 8px;border-radius:18px 18px 4px 4px;background:var(--c1);border-top:10px solid rgba(0,0,0,.25)}
.fg--w-tellflash .wf-floor{display:grid;grid-template-columns:repeat(5,minmax(40px,52px));gap:6px;justify-content:center}
.fg--w-tellflash .wf-win{display:block;height:48px;border-radius:8px 8px 3px 3px;border:3px solid #fff}
.fg--w-tellflash .wf-on{background:radial-gradient(circle,#fff7b0,#ffc928)}
.fg--w-tellflash .wf-off{background:#22305c}
.fg--w-tellflash .wf-blind{background:repeating-linear-gradient(#c9ced8 0 7px,#9aa1b1 7px 10px)}
.fg--w-tellflash .wf-row{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:.6rem}
.fg--w-tellflash .wf-tool,.fg--w-tellflash .wf-slot{display:flex;align-items:center;gap:.4rem;min-height:56px;padding:.3rem 1rem;border:3px solid var(--c1);border-radius:16px;background:var(--c2);color:var(--ink);font-size:1.3rem;font-weight:800;cursor:pointer}
.fg--w-tellflash .wf-slot[aria-pressed="true"]{outline:4px solid var(--ink);outline-offset:2px}
.fg--w-tellflash .wf-mini{display:inline-block;width:14px;height:20px;border-radius:4px 4px 2px 2px;border:2px solid #fff;box-shadow:0 0 0 1px var(--ink)}
.fg--w-tellflash .wf-five{display:inline-flex;gap:2px}
.fg--w-tellflash .wf-value{min-width:1.6em;text-align:center;border-bottom:4px solid var(--ink)}
.fg--w-tellflash .wf-pad{display:grid;grid-template-columns:repeat(6,minmax(48px,56px));justify-content:center;gap:6px}
.fg--w-tellflash .wf-key{min-height:52px;padding:0;border:3px solid var(--c1);border-radius:12px;background:#fff;color:#1c2340;font-size:1.4rem;font-weight:800;cursor:pointer}
.fg--w-tellflash .wf-sum{margin:0;font-size:1.4rem;font-weight:800;color:var(--ink);text-align:center}
.fg--w-tellflash button:disabled{opacity:.55;cursor:default}
`;

const FLOORS = [
  [0, 1, 2, 3, 4],
  [5, 6, 7, 8, 9],
];
const NUMBERS = Array.from({ length: 11 }, (_, i) => i);

/** Window Flash: look at the lit windows for a moment, then tell both parts of the ten. */
export function TellFlashGame({ scene, outcome, onAnswer }: SceneRendererProps<TellFlashData>) {
  useGameStyles("w-tellflash", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [looks, setLooks] = useState(0);
  const [showing, setShowing] = useState(false);
  const [values, setValues] = useState<(number | undefined)[]>([undefined, undefined]);
  const [active, setActive] = useState(0);
  const { lit, asks, ms, words, skin, ui } = scene;
  // Once answered, the windows stay up so the child can check what they told.
  const visible = showing || outcome !== "pending";
  const idle = locked || looks === 0;
  const [first, dark] = values;
  const total = lit.length;

  useEffect(() => {
    if (!showing) return undefined;
    const timer = window.setTimeout(() => setShowing(false), ms);
    return () => window.clearTimeout(timer);
  }, [showing, ms]);

  const tell = (n: number) => {
    setShowing(false);
    const next = values.map((v, i) => (i === active ? n : v));
    setValues(next);
    const empty = next.indexOf(undefined);
    if (empty >= 0) setActive(empty);
  };

  const mini = (className: string) => <i className={`wf-mini ${className}`} />;

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-tellflash">
      <div className="wf-tower" role="img" aria-label={visible ? words.shown : words.hidden}>
        {FLOORS.map((floor, f) => (
          <div key={f} className="wf-floor">
            {floor.map((i) => (
              <span key={i} className={`wf-win ${!visible ? "wf-blind" : lit.includes(i) ? "wf-on" : "wf-off"}`} />
            ))}
          </div>
        ))}
      </div>
      <button
        type="button"
        className="wf-tool"
        aria-label={looks === 0 ? words.look : words.again}
        disabled={locked || showing}
        onClick={() => {
          setShowing(true);
          setLooks(looks + 1);
          announce(words.shown);
        }}
      >
        <span aria-hidden="true">👁️</span>
        {looks === 0 ? words.look : words.again}
      </button>
      <div className="wf-row">
        {asks.map((ask, i) => (
          <button
            key={ask}
            type="button"
            className="wf-slot"
            aria-label={`${words[ask]} ${values[i] === undefined ? "?" : String(values[i])}`}
            aria-pressed={active === i}
            disabled={idle}
            onClick={() => setActive(i)}
          >
            {ask === "more" ? (
              <>
                <span className="wf-five" aria-hidden="true">
                  {FLOORS[0]!.map((w) => (
                    <i key={w} className="wf-mini wf-on" />
                  ))}
                </span>
                <span aria-hidden="true">+</span>
              </>
            ) : null}
            <span aria-hidden="true">{mini(ask === "dark" ? "wf-off" : "wf-on")}</span>
            <span className="wf-value" aria-hidden="true">
              {values[i] ?? "?"}
            </span>
          </button>
        ))}
      </div>
      <div className="wf-pad">
        {NUMBERS.map((n) => (
          <button key={n} type="button" className="wf-key" aria-label={`${words.number} ${String(n)}`} disabled={idle} onClick={() => tell(n)}>
            {n}
          </button>
        ))}
      </div>
      {outcome === "correct" ? (
        <p className="wf-sum">
          {asks[0] === "more" ? `5 ${words.and} ${String(total - 5)} = ${String(total)}. ` : ""}
          {`${String(total)} ${words.and} ${String(10 - total)} ${words.make} 10`}
        </p>
      ) : null}
      <button
        type="button"
        className="fg-go"
        aria-label={words.done}
        disabled={idle || first === undefined || dark === undefined}
        onClick={() => {
          setShowing(false);
          send(`L${String(first)}D${String(dark)}`);
        }}
      >
        ✓ {words.done}
      </button>
      {region}
    </GameShell>
  );
}
