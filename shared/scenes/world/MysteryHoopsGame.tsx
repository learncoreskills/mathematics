import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { judgeHoops } from "../../world-games/mysteryhoops.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { HoopBalloon, MysteryHoopsGame as HoopsData } from "./types.js";

const CSS = `
.fg--w-mysteryhoops .mh-hoops{display:flex;flex-wrap:wrap;gap:.6rem;justify-content:center;width:min(96vw,640px)}
.fg--w-mysteryhoops .mh-hoop{flex:1 1 260px;display:flex;flex-direction:column;align-items:center;gap:.4rem;padding:.7rem;border:7px solid var(--c1);border-radius:48px;background:#fff;color:var(--ink)}
.fg--w-mysteryhoops .mh-hoop-b{border-style:dashed}
.fg--w-mysteryhoops .mh-head{margin:0;font-weight:900;text-align:center}
.fg--w-mysteryhoops .mh-row{display:flex;flex-wrap:wrap;gap:.3rem;justify-content:center;align-items:flex-end;min-height:64px}
.fg--w-mysteryhoops .mh-new{border-top:2px dotted var(--c1);width:100%;padding-top:.3rem}
.fg--w-mysteryhoops .mh-one{display:grid;place-items:center;min-width:60px;min-height:64px;padding:2px;border:3px solid transparent;border-radius:16px;background:transparent}
.fg--w-mysteryhoops button.mh-one{cursor:pointer;border-color:var(--c1);background:#fff}
.fg--w-mysteryhoops button.mh-one[aria-pressed="true"]{background:color-mix(in srgb,var(--c2) 45%,white);transform:translateY(-5px)}
.fg--w-mysteryhoops .mh-tray{display:flex;flex-wrap:wrap;gap:.5rem;justify-content:center;min-height:70px}
.fg--w-mysteryhoops .mh-btn{min-height:48px;padding:.3rem 1rem;display:inline-flex;align-items:center;gap:.4rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
.fg--w-mysteryhoops .mh-btn[aria-pressed="true"]{background:var(--c2);box-shadow:0 0 0 3px var(--ink)}
.fg--w-mysteryhoops .mh-btn:disabled,.fg--w-mysteryhoops button.mh-one:disabled{opacity:.55;cursor:default}
.fg--w-mysteryhoops .mh-signs{display:flex;flex-wrap:wrap;gap:.5rem;justify-content:center}
`;

const PAINT: Record<string, string> = { red: "#d62828", blue: "#1d6fd8", yellow: "#ffc933", purple: "#8e44ad" };

const OUTLINES: Record<string, string> = {
  round: "M20 3C30 3 37 11 37 21S30 39 20 39S3 31 3 21S10 3 20 3Z",
  square: "M7 5H33Q36 5 36 8V35Q36 38 33 38H7Q4 38 4 35V8Q4 5 7 5Z",
  star: "M20 1L26 14L39 15L29 25L32 39L20 32L8 39L11 25L1 15L14 14Z",
  heart: "M20 39C8 30 2 23 2 14C2 7 7 3 12 3C16 3 19 6 20 9C21 6 24 3 28 3C33 3 38 7 38 14C38 23 32 30 20 39Z",
};

function Balloon({ b }: { b: HoopBalloon }) {
  const width = b.size === "small" ? 34 : 54;
  return (
    <svg width={width} height={width * 1.3} viewBox="0 0 40 52" aria-hidden="true">
      <path d="M20 39q-5 6 0 12" fill="none" stroke="#444" strokeWidth="1.5" />
      <path d={OUTLINES[b.shape]} fill={PAINT[b.colour]} stroke="#222" strokeWidth="1.5" />
      {b.dots === "dots" ? [[14, 15], [26, 15], [20, 23], [15, 28], [25, 28]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="2.6" fill="#fff" stroke="#222" strokeWidth=".8" />) : null}
    </svg>
  );
}

/** A small picture beside a sign's word: paint for a colour, an outline for a shape, two sizes, or spots. */
function SignPicture({ id }: { id: string }) {
  const [trait, value] = id.split(":") as [string, string];
  return (
    <svg width="28" height="28" viewBox="0 0 40 40" aria-hidden="true">
      {trait === "colour" ? <path d="M6 20Q4 6 18 7Q34 2 35 17Q40 34 22 33Q7 38 6 20Z" fill={PAINT[value]} stroke="#222" strokeWidth="2" /> : null}
      {trait === "shape" ? <path d={OUTLINES[value]} fill="none" stroke="#222" strokeWidth="3" /> : null}
      {trait === "size" ? (
        <>
          <circle cx="14" cy="20" r="12" fill={value === "big" ? "#222" : "none"} stroke="#222" strokeWidth="2" />
          <circle cx="33" cy="26" r="6" fill={value === "small" ? "#222" : "none"} stroke="#222" strokeWidth="2" />
        </>
      ) : null}
      {trait === "dots" ? (
        <>
          <circle cx="20" cy="20" r="17" fill="none" stroke="#222" strokeWidth="3" />
          {value === "dots" ? [[14, 14], [27, 17], [17, 27]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="4" fill="#222" />) : null}
        </>
      ) : null}
    </svg>
  );
}

/** Mystery Hoops: work out the secret rule, sort the new balloons, then hang the sign that says the rule. */
export function MysteryHoopsGame({ scene, outcome, onAnswer }: SceneRendererProps<HoopsData>) {
  useGameStyles("w-mysteryhoops", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [held, setHeld] = useState("");
  const [placed, setPlaced] = useState<Record<string, "a" | "b">>({});
  const [sign, setSign] = useState("");
  const { shownA, shownB, fresh, signs, rule, words, skin, ui } = scene;
  const waiting = fresh.filter((b) => placed[b.id] === undefined);
  const chosen = signs.find((s) => s.id === sign);

  const hoop = (id: "a" | "b") => {
    const head = id === "a" ? words.headA : words.headB;
    const label = chosen === undefined ? "?" : id === "a" ? chosen.text : `${words.not} ${chosen.text}`;
    return (
      <section className={`mh-hoop mh-hoop-${id}`} aria-label={head}>
        <p className="mh-head">{head}</p>
        <p className="mh-head">{label}</p>
        <div className="mh-row">
          {(id === "a" ? shownA : shownB).map((b) => (
            <span key={b.id} className="mh-one" role="img" aria-label={b.name}>
              <Balloon b={b} />
            </span>
          ))}
        </div>
        <div className="mh-row mh-new">
          {fresh
            .filter((b) => placed[b.id] === id)
            .map((b) => (
              <button
                key={b.id}
                type="button"
                className="mh-one"
                disabled={locked}
                aria-label={`${words.back} ${b.name}`}
                onClick={() => {
                  const next = { ...placed };
                  delete next[b.id];
                  setPlaced(next);
                  announce(`${words.back} ${b.name}`);
                }}
              >
                <Balloon b={b} />
              </button>
            ))}
        </div>
        <button
          type="button"
          className="mh-btn"
          disabled={locked || held === ""}
          onClick={() => {
            setPlaced({ ...placed, [held]: id });
            setHeld("");
            announce(`${words.put} ${id === "a" ? words.hoopA : words.hoopB}`);
          }}
        >
          {`${words.put} ${id === "a" ? words.hoopA : words.hoopB}`}
        </button>
      </section>
    );
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-mysteryhoops">
      <div className="mh-hoops">
        {hoop("a")}
        {hoop("b")}
      </div>
      <div className="mh-tray" role="group" aria-label={words.tray}>
        {waiting.map((b) => (
          <button key={b.id} type="button" className="mh-one" disabled={locked} aria-label={b.name} aria-pressed={held === b.id} onClick={() => setHeld(held === b.id ? "" : b.id)}>
            <Balloon b={b} />
          </button>
        ))}
      </div>
      <div className="mh-signs" role="group" aria-label={words.signs}>
        {signs.map((s) => (
          <button key={s.id} type="button" className="mh-btn" disabled={locked} aria-label={s.text} aria-pressed={sign === s.id} onClick={() => setSign(sign === s.id ? "" : s.id)}>
            <SignPicture id={s.id} />
            {s.text}
          </button>
        ))}
      </div>
      <button type="button" className="fg-go" disabled={locked || waiting.length > 0 || sign === ""} onClick={() => send(judgeHoops(rule, shownA, fresh, placed, sign))}>
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
