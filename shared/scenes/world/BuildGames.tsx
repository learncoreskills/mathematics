import { useEffect, useRef, useState, type CSSProperties } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import { ClockFace, PICTURE_CSS, PictureView } from "./Pictures.js";
import type { ClockGame as ClockData, HopGame as HopData, KeypadGame as KeypadData, TrayGame as TrayData } from "./types.js";

const KEYPAD_CSS = `
.fg--w-keypad .kp-body{width:min(92vw,330px);border-radius:22px;background:linear-gradient(180deg,var(--c1),color-mix(in srgb,var(--c1) 60%,black));padding:.8rem;box-shadow:0 8px 0 rgba(0,0,0,.22);display:flex;flex-direction:column;gap:.6rem}
.fg--w-keypad .kp-screen{min-height:74px;border-radius:14px;background:#1e2a24;color:#d6ffd9;display:flex;flex-direction:column;align-items:flex-end;justify-content:center;padding:.3rem .8rem;border:4px solid rgba(0,0,0,.35)}
.fg--w-keypad .kp-expr{font-size:2rem;font-weight:700;overflow-wrap:anywhere;text-align:right}
.fg--w-keypad .kp-val{font-size:2rem;font-weight:900;min-height:2.4rem;letter-spacing:.05em}
.fg--w-keypad .kp-keys{display:grid;grid-template-columns:repeat(3,1fr);gap:.4rem}
.fg--w-keypad .kp-keys button{min-height:50px;border:0;border-radius:12px;background:#fff;color:var(--ink);font:inherit;font-size:1.4rem;font-weight:900;cursor:pointer;box-shadow:0 4px 0 rgba(0,0,0,.25)}
.fg--w-keypad .kp-keys button:active:not(:disabled){transform:translateY(3px);box-shadow:0 1px 0 rgba(0,0,0,.25)}
.fg--w-keypad .kp-keys button:disabled{opacity:.4}
`;

/** Keypad: read the sum on the screen, type the answer, press Go. */
export function KeypadGame({ scene, outcome, onAnswer }: SceneRendererProps<KeypadData>) {
  useGameStyles("w-keypad", KEYPAD_CSS);
  useGameStyles("w-pictures", PICTURE_CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [typed, setTyped] = useState("");
  const { skin, ui } = scene;
  const press = (ch: string) => {
    if (locked || typed.length >= scene.maxLen) return;
    if (ch === "-" && typed !== "") return;
    if (ch === "." && (typed.includes(".") || typed === "" || typed === "-")) return;
    const next = typed + ch;
    setTyped(next);
    announce(next);
  };
  const erase = () => {
    const next = typed.slice(0, -1);
    setTyped(next);
    announce(next === "" ? (ui["cleared"] ?? "") : next);
  };
  // The physical keyboard works too: digits, - and . type, Backspace erases, Enter sends. Once something is typed,
  // Enter sends it even while a button has the focus because it was clicked (a keypad key, or any button the child
  // went on typing from), instead of pressing that button again. A button reached with Tab still answers to Enter,
  // and every key answers to Space. Keys aimed at a text field, select or editable area belong to that field.
  // The handler lives in a ref so the document listener is added once and always sees the latest state.
  const typedFrom = useRef<EventTarget | null>(null);
  const onKey = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
    const t = e.target;
    if (t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.closest('[contenteditable]:not([contenteditable="false"])') !== null)) return;
    if (/^[0-9.-]$/.test(e.key)) {
      e.preventDefault();
      if ((e.key === "-" && !scene.allowNeg) || (e.key === "." && !scene.allowDot)) return;
      typedFrom.current = t;
      press(e.key);
    } else if (e.key === "Backspace") {
      e.preventDefault();
      if (!locked && typed !== "") erase();
    } else if (e.key === "Enter" && (!(t instanceof HTMLButtonElement) || t.closest(".kp-keys") !== null || t === typedFrom.current)) {
      if (!locked && typed !== "" && typed !== "-") {
        e.preventDefault();
        send(typed);
      }
    }
  };
  const onKeyRef = useRef(onKey);
  useEffect(() => {
    onKeyRef.current = onKey;
  });
  useEffect(() => {
    const handler = (e: KeyboardEvent) => onKeyRef.current(e);
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, []);
  const shown = typed.replace("-", "−");
  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-keypad">
      {scene.picture !== undefined && <PictureView picture={scene.picture} />}
      <div className="kp-body">
        <div className="kp-screen" role="group" aria-label={ui["screen"]}>
          <span className="kp-expr">{scene.expr}</span>
          <span className="kp-val">
            {scene.prefix}
            {shown === "" ? "…" : shown}
            {scene.suffix !== undefined && ` ${scene.suffix}`}
          </span>
        </div>
        <div className="kp-keys">
          {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((k) => (
            <button key={k} type="button" disabled={locked} onClick={() => press(k)}>
              {k}
            </button>
          ))}
          {scene.allowNeg ? (
            <button type="button" disabled={locked || typed !== ""} aria-label={ui["minus"]} onClick={() => press("-")}>
              −
            </button>
          ) : scene.allowDot ? (
            <button type="button" disabled={locked} aria-label={ui["dot"]} onClick={() => press(".")}>
              .
            </button>
          ) : (
            <span />
          )}
          <button type="button" disabled={locked} onClick={() => press("0")}>
            0
          </button>
          <button type="button" disabled={locked || typed === ""} aria-label={ui["erase"]} onClick={erase}>
            ⌫
          </button>
          {scene.allowNeg && scene.allowDot && (
            <button type="button" disabled={locked} aria-label={ui["dot"]} onClick={() => press(".")}>
              .
            </button>
          )}
        </div>
      </div>
      <button type="button" className="fg-go" disabled={locked || typed === "" || typed === "-"} onClick={() => send(typed)}>
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}

const TRAY_CSS = `
.fg--w-tray .tr-tray{display:flex;flex-wrap:wrap;gap:.4rem;justify-content:center;align-items:center;width:min(92vw,420px);min-height:84px;padding:.6rem;border-radius:18px;background:repeating-linear-gradient(135deg,color-mix(in srgb,var(--c1) 14%,white) 0 10px,color-mix(in srgb,var(--c1) 8%,white) 10px 20px);border:4px solid var(--c1)}
.fg--w-tray .tr-total{font-family:var(--font-display,inherit);font-size:1.6rem;font-weight:900}
.fg--w-tray .tr-piece{min-width:56px;height:56px;padding:0 .5rem;border-radius:50%;border:4px solid rgba(0,0,0,.25);background:radial-gradient(circle at 35% 30%,#fff,var(--c2));color:var(--ink);font:inherit;font-size:1.15rem;font-weight:900;cursor:pointer;box-shadow:0 5px 0 rgba(0,0,0,.2);display:grid;place-items:center}
.fg--w-tray .tr-piece:hover:not(:disabled){transform:translateY(-4px)}
.fg--w-tray .tr-piece em{font-style:normal;font-size:.8rem;display:block;line-height:1}
.fg--w-tray .tr-shelf{display:flex;flex-wrap:wrap;gap:.6rem;justify-content:center}
.fg--w-tray .tr-on{animation:fg-pop .3s ease}
.fg--w-tray .tr-actions{display:flex;gap:.8rem;flex-wrap:wrap;justify-content:center}
.fg--w-tray .tr-reset{min-height:48px;padding:.3rem 1.2rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
`;

/** Tray: tap pieces onto the tray until it matches the target. */
export function TrayGame({ scene, outcome, onAnswer }: SceneRendererProps<TrayData>) {
  useGameStyles("w-tray", TRAY_CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [placed, setPlaced] = useState<number[]>([]);
  const { pieces, skin, ui } = scene;
  const total = placed.reduce((s, v) => s + v, 0);
  const full = placed.length >= scene.cap;
  const unit = scene.unit === undefined ? "" : ` ${scene.unit}`;
  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-tray">
      <div className="tr-tray" role="group" aria-label={ui["tray"]}>
        {placed.map((v, i) => {
          const p = pieces.find((x) => x.value === v)!;
          return (
            <button
              key={i}
              type="button"
              className="tr-piece tr-on"
              disabled={locked}
              aria-label={`${ui["remove"]} ${p.label}`}
              onClick={() => {
                setPlaced(placed.filter((_, k) => k !== i));
                announce(`${total - v}${unit}`);
              }}
            >
              {p.emoji !== undefined && <em aria-hidden="true">{p.emoji}</em>}
              {p.label}
            </button>
          );
        })}
        {placed.length === 0 && <span className="fg-hint">{ui["empty"]}</span>}
      </div>
      {scene.showTotal && (
        <p className="tr-total" aria-live="polite">
          {total}
          {unit}
        </p>
      )}
      <div className="tr-shelf" role="group" aria-label={ui["shelf"]}>
        {pieces.map((p) => (
          <button
            key={p.id}
            type="button"
            className="tr-piece"
            disabled={locked || full}
            aria-label={`${ui["add"]} ${p.label}`}
            onClick={() => {
              setPlaced([...placed, p.value]);
              announce(`${total + p.value}${unit}`);
            }}
          >
            {p.emoji !== undefined && <em aria-hidden="true">{p.emoji}</em>}
            {p.label}
          </button>
        ))}
      </div>
      <div className="tr-actions">
        <button type="button" className="tr-reset" disabled={locked || placed.length === 0} onClick={() => setPlaced([])}>
          {ui["reset"]}
        </button>
        <button type="button" className="fg-go" disabled={locked || placed.length === 0} onClick={() => send([...placed].sort((a, b) => b - a).join(","))}>
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}

const CLOCK_CSS = `
.fg--w-clock .ck-ask{font-family:var(--font-display,inherit);font-size:1.8rem;font-weight:900}
.fg--w-clock .ck-dials{display:flex;gap:1.4rem;flex-wrap:wrap;justify-content:center}
.fg--w-clock .ck-dial{display:flex;flex-direction:column;align-items:center;gap:.3rem}
.fg--w-clock .ck-dial b{font-size:.85rem}
.fg--w-clock .ck-dial button{width:96px;min-height:46px;border:0;border-radius:12px;background:var(--c1);color:#fff;font:inherit;font-size:1.05rem;font-weight:900;cursor:pointer;box-shadow:0 4px 0 color-mix(in srgb,var(--c1) 45%,black)}
`;

/** Clock: turn the hour and minute hands to the time asked. */
export function ClockGame({ scene, outcome, onAnswer }: SceneRendererProps<ClockData>) {
  useGameStyles("w-pictures", PICTURE_CSS);
  useGameStyles("w-clock", CLOCK_CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [h, setH] = useState(scene.startH);
  const [m, setM] = useState(scene.startM);
  const { skin, ui } = scene;
  const text = `${h}:${String(m).padStart(2, "0")}`;
  const moveH = (d: number) => {
    const next = ((h - 1 + d + 12) % 12) + 1;
    setH(next);
    announce(`${next}:${String(m).padStart(2, "0")}`);
  };
  const moveM = (d: number) => {
    const next = (m + d * scene.step + 60) % 60;
    setM(next);
    announce(`${h}:${String(next).padStart(2, "0")}`);
  };
  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-clock">
      <p className="ck-ask">{scene.ask}</p>
      <ClockFace h={h} m={m} />
      <div className="ck-dials">
        <div className="ck-dial" role="group" aria-label={ui["hours"]}>
          <button type="button" disabled={locked} onClick={() => moveH(1)}>
            {ui["hourUp"]}
          </button>
          <button type="button" disabled={locked} onClick={() => moveH(-1)}>
            {ui["hourDown"]}
          </button>
        </div>
        <div className="ck-dial" role="group" aria-label={ui["minutes"]}>
          <button type="button" disabled={locked} onClick={() => moveM(1)}>
            {ui["minUp"]}
          </button>
          <button type="button" disabled={locked} onClick={() => moveM(-1)}>
            {ui["minDown"]}
          </button>
        </div>
      </div>
      <button type="button" className="fg-go" disabled={locked} onClick={() => send(text)}>
        {ui["set"]}
      </button>
      {region}
    </GameShell>
  );
}

const HOP_CSS = `
.fg--w-hop .hp-ask{font-family:var(--font-display,inherit);font-size:1.5rem;font-weight:900;text-align:center}
.fg--w-hop .hp-line{display:flex;align-items:flex-end;width:min(94vw,520px);overflow-x:auto;padding:.2rem .2rem .4rem}
.fg--w-hop .hp-pad{flex:1;min-width:46px;min-height:96px;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:.15rem;padding:0 .1rem .25rem;border:0;border-bottom:6px solid var(--c1);background:transparent;color:var(--ink);font:inherit;font-weight:800;font-size:.95rem;cursor:pointer;position:relative}
.fg--w-hop .hp-pad:hover:not(:disabled){background:color-mix(in srgb,var(--c1) 12%,transparent)}
.fg--w-hop .hp-pad[aria-pressed="true"]{background:color-mix(in srgb,var(--c1) 22%,transparent)}
.fg--w-hop .hp-pad i{font-style:normal;font-size:2rem;min-height:2.4rem;line-height:2.4rem;display:block}
.fg--w-hop .hp-pad i.here{animation:hp-jump .45s ease}
@keyframes hp-jump{40%{transform:translateY(-26px)}}
`;

/** Hop: a hopper on a number line; tap the tick it should land on, then go. */
export function HopGame({ scene, outcome, onAnswer }: SceneRendererProps<HopData>) {
  useGameStyles("w-hop", HOP_CSS);
  useGameStyles("w-pictures", PICTURE_CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [at, setAt] = useState<number | null>(null);
  const { ticks, skin, ui } = scene;
  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-hop">
      {scene.picture !== undefined && <PictureView picture={scene.picture} />}
      <div className="hp-line" role="group" aria-label={ui["title"]}>
        {ticks.map((t, i) => (
          <button
            key={t.id}
            type="button"
            className="hp-pad"
            style={{ "--i": i } as CSSProperties}
            aria-pressed={at === i}
            disabled={locked}
            onClick={() => {
              setAt(i);
              announce(t.label);
            }}
          >
            <i className={at === i ? "here" : ""} aria-hidden="true">
              {(at ?? scene.start) === i ? skin.hero : ""}
            </i>
            {t.label}
          </button>
        ))}
      </div>
      <button type="button" className="fg-go" disabled={locked || at === null} onClick={() => at !== null && send(ticks[at]!.id)}>
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
