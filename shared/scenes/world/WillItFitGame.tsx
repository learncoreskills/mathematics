import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { WillItFitGame as FitData, WillItFitPlace } from "./types.js";

const CSS = `
.fg--w-willitfit .wf-nav{display:flex;flex-wrap:wrap;gap:.6rem;justify-content:center}
.fg--w-willitfit .wf-tab{min-width:88px;min-height:56px;padding:.3rem .8rem;border:4px solid var(--c1);border-radius:14px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
.fg--w-willitfit .wf-tab[aria-pressed="true"]{box-shadow:0 0 0 4px var(--ink)}
.fg--w-willitfit .wf-view{position:relative;width:min(94vw,560px);height:190px;border-radius:18px;border:4px solid var(--c1);background:#eef6fb;overflow:hidden}
.fg--w-willitfit .wf-part{position:absolute;display:block}
.fg--w-willitfit .wf-wall{top:0;bottom:30px;background:repeating-linear-gradient(0deg,#c9a27e 0 20px,#a67c5b 20px 23px)}
.fg--w-willitfit .wf-jamb{top:14px;bottom:30px;width:6px}
.fg--w-willitfit .wf-floor{left:0;right:0;bottom:0;height:30px;background:#8d8d8d}
.fg--w-willitfit .wf-top{top:92px;height:38px;border-radius:8px;background:#8d5524;display:grid;place-items:center;font-size:1.7rem}
.fg--w-willitfit .wf-leg{top:128px;width:8px;height:34px;background:#5d3716}
.fg--w-willitfit .wf-tabletop{top:92px;height:14px;border-radius:4px;background:#8d5524}
.fg--w-willitfit .wf-tableleg{top:104px;width:10px;height:58px;background:#5d3716}
.fg--w-willitfit .wf-chest{top:98px;height:64px;box-sizing:border-box;border:4px solid #5d3716;background:#a1662f}
.fg--w-willitfit .wf-lid{top:90px;height:24px;box-sizing:border-box;border:4px solid #5d3716;border-radius:14px 14px 0 0;background:#8d5524}
.fg--w-willitfit .wf-lock{top:106px;width:14px;height:18px;margin-left:-7px;border-radius:3px;background:#f2b600}
.fg--w-willitfit .wf-articon{display:inline-block;vertical-align:middle}
.fg--w-willitfit .wf-string{top:66px;height:8px;background:#e65100;border-radius:4px}
.fg--w-willitfit .wf-knot{top:58px;width:8px;height:24px;margin-left:-4px;background:#212121;border-radius:4px}
.fg--w-willitfit .wf-pull{width:min(94vw,560px);display:grid;gap:.5rem;justify-items:center;color:var(--ink);font-weight:800}
.fg--w-willitfit .wf-pull input{width:100%;height:48px;accent-color:#e65100;cursor:pointer}
.fg--w-willitfit .wf-btn{min-width:110px;min-height:52px;padding:.4rem 1.2rem;border:4px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:900;cursor:pointer}
.fg--w-willitfit .wf-btn[aria-pressed="true"]{background:var(--c1);color:#fff}
.fg--w-willitfit .wf-marks{display:flex;gap:.8rem;flex-wrap:wrap;justify-content:center}
.fg--w-willitfit .wf-note{margin:0;min-height:1.4em;font-weight:800;color:var(--ink);text-align:center}
.fg--w-willitfit button:disabled{opacity:.6;cursor:default}
`;

type Mark = "y" | "n" | null;

const COLORS: Record<WillItFitPlace["color"], string> = {
  red: "#c62828",
  blue: "#1565c0",
  green: "#2e7d32",
  wood: "#8d5524",
  purple: "#6a3d9a",
};

const pct = (n: number): string => `${n}%`;

/** The small table or storage chest on a place button, seen side-on. */
function ArtIcon({ art }: { art: "table" | "chest" }) {
  return (
    <svg className="wf-articon" width="30" height="20" viewBox="0 0 30 20" aria-hidden="true" fill="#8d5524">
      {art === "table" ? (
        <path d="M0 2h30v5H0zM3 7h4v13H3zM23 7h4v13h-4z" />
      ) : (
        <>
          <path d="M1 8q0-7 7-7h14q7 0 7 7zM1 9h28v11H1z" />
          <path d="M13 7h4v6h-4z" fill="#f2b600" />
        </>
      )}
    </svg>
  );
}

/** One place seen on its own: a doorway or a piece of furniture, with the string laid from its left end. */
function View({ place, string, label }: { place: WillItFitPlace; string: number; label: string }) {
  const { left, size } = place;
  return (
    <div className="wf-view" role="img" aria-label={label}>
      <span className="wf-part wf-floor" />
      {place.kind === "door" ? (
        <>
          <span className="wf-part wf-wall" style={{ left: 0, width: pct(left) }} />
          <span className="wf-part wf-wall" style={{ left: pct(left + size), right: 0 }} />
          <span className="wf-part wf-jamb" style={{ left: `calc(${pct(left)} - 6px)`, background: COLORS[place.color] }} />
          <span className="wf-part wf-jamb" style={{ left: pct(left + size), background: COLORS[place.color] }} />
        </>
      ) : place.art === "chest" ? (
        <>
          <span className="wf-part wf-chest" style={{ left: pct(left), width: pct(size) }} />
          <span className="wf-part wf-lid" style={{ left: pct(left), width: pct(size) }} />
          <span className="wf-part wf-lock" style={{ left: pct(left + size / 2) }} />
        </>
      ) : place.art === "table" ? (
        <>
          <span className="wf-part wf-tabletop" style={{ left: pct(left), width: pct(size) }} />
          <span className="wf-part wf-tableleg" style={{ left: `calc(${pct(left)} + 6px)` }} />
          <span className="wf-part wf-tableleg" style={{ left: `calc(${pct(left + size)} - 16px)` }} />
        </>
      ) : (
        <>
          <span className="wf-part wf-top" style={{ left: pct(left), width: pct(size) }}>
            {place.icon}
          </span>
          <span className="wf-part wf-leg" style={{ left: pct(left) }} />
          <span className="wf-part wf-leg" style={{ left: `calc(${pct(left + size)} - 8px)` }} />
        </>
      )}
      <span className="wf-part wf-knot" style={{ left: pct(left) }} />
      {string > 0 ? (
        <>
          <span className="wf-part wf-string" style={{ left: pct(left), width: pct(string) }} />
          <span className="wf-part wf-knot" style={{ left: pct(left + string) }} />
        </>
      ) : null}
    </div>
  );
}

/** Will It Fit?: copy a length with string, carry it to the other places and mark what goes through. */
export function WillItFitGame({ scene, outcome, onAnswer }: SceneRendererProps<FitData>) {
  useGameStyles("w-willitfit", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { source, places, max, words, skin, ui } = scene;
  const [pull, setPull] = useState(0);
  const [held, setHeld] = useState(false);
  const [note, setNote] = useState("");
  const [at, setAt] = useState(-1);
  const [marks, setMarks] = useState<Mark[]>(() => places.map(() => null));

  const place = places[at] ?? source;
  const string = held ? source.size : pull;
  const seen = !held || at < 0 ? "" : string > place.size ? words.past : words.before;

  const say = (text: string): void => {
    setNote(text);
    announce(text);
  };

  const hold = (): void => {
    // The string copies the length only when both of its ends touch both ends.
    if (Math.abs(pull - source.size) > 2) {
      say(pull < source.size ? words.short : words.long);
      return;
    }
    setHeld(true);
    setAt(0);
    say(words.held);
  };

  const wordFor = (m: Mark): string => (m === "y" ? words.fits : words.big);

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-willitfit">
      {held ? (
        <div className="wf-nav" role="group" aria-label={words.walk}>
          {[source, ...places].map((p, k) => {
            const i = k - 1;
            const mark = marks[i] ?? null;
            return (
              <button
                key={p.id}
                type="button"
                className="wf-tab"
                aria-pressed={at === i}
                aria-label={mark === null ? p.name : `${p.name}, ${wordFor(mark)}`}
                style={p.kind === "door" ? { borderColor: COLORS[p.color] } : undefined}
                onClick={() => {
                  setAt(i);
                  setNote("");
                }}
              >
                <span aria-hidden="true">
                  {p.art ? <ArtIcon art={p.art} /> : p.icon} {p.name}
                  {mark === null ? "" : mark === "y" ? " ✅" : " ⛔"}
                </span>
              </button>
            );
          })}
        </div>
      ) : null}
      <View place={place} string={string} label={seen === "" ? place.name : `${place.name}. ${seen}`} />
      <p className="wf-note">{note}</p>
      {!held ? (
        <div className="wf-pull">
          <label htmlFor="wf-string">{words.string}</label>
          <input
            id="wf-string"
            type="range"
            min={0}
            max={max}
            step={2}
            value={pull}
            disabled={locked}
            onChange={(e) => {
              setPull(Number(e.target.value));
              setNote("");
            }}
          />
          <button type="button" className="wf-btn" disabled={locked || pull === 0} onClick={hold}>
            {words.hold}
          </button>
        </div>
      ) : null}
      {held && at >= 0 ? (
        <div className="wf-marks">
          {(["y", "n"] as const).map((m) => (
            <button
              key={m}
              type="button"
              className="wf-btn"
              disabled={locked}
              aria-pressed={marks[at] === m}
              aria-label={`${place.name}: ${wordFor(m)}`}
              onClick={() => {
                setMarks(marks.map((q, j) => (j === at ? m : q)));
                announce(`${place.name}: ${wordFor(m)}`);
              }}
            >
              {wordFor(m)}
            </button>
          ))}
        </div>
      ) : null}
      <button type="button" className="fg-go" disabled={locked || marks.some((m) => m === null)} onClick={() => send(marks.join(""))}>
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
