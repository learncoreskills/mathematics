import { useEffect, useId, useRef, useState, type CSSProperties } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import { PICTURE_CSS, PictureView } from "./Pictures.js";
import type { CatchGame as CatchData, DuelGame as DuelData, OrderGame as OrderData, PickGame as PickData, SortGame as SortData } from "./types.js";

export const PICK_COLORS = ["#e8553a", "#2f9a4b", "#3b7be0", "#c43bd0", "#e0a31a", "#0f9d8a"];
const COLORS = PICK_COLORS;

export const PICK_CSS = `
.fg--w-pick .pk-sky{display:flex;flex-wrap:wrap;gap:.7rem 1rem;justify-content:center;align-items:flex-end;width:100%;min-height:110px;padding-top:.4rem}
.fg--w-pick .pk{position:relative;min-width:84px;min-height:72px;padding:.3rem .9rem;border:0;color:#fff;font:inherit;font-size:1.3rem;font-weight:900;cursor:pointer;display:grid;place-items:center;text-shadow:0 2px 0 rgba(0,0,0,.25);background:color-mix(in srgb,var(--b,var(--c1)) 65%,black);animation:pk-float var(--dur,3s) ease-in-out infinite;animation-delay:var(--del,0s)}
.fg--w-pick .pk:hover:not(:disabled){filter:brightness(1.1)}
.fg--w-pick .pk:hover:not(:disabled):not(.hit),.fg--w-pick .pk:focus-visible:not(:disabled):not(.hit),.fg--w-pick .pk:active:not(:disabled):not(.hit){animation-play-state:paused}
.fg--w-pick .pk:disabled:not(.hit){filter:grayscale(.6);animation-play-state:paused}
.fg--w-pick .pk.hit{animation:pk-hit .35s ease forwards}
.fg--w-pick .pk--balloon{min-height:92px;border-radius:50% 50% 48% 48% / 56% 56% 44% 44%;box-shadow:inset -8px -10px 0 rgba(0,0,0,.14),0 5px 0 rgba(0,0,0,.14)}
.fg--w-pick .pk--balloon::after{content:"";position:absolute;left:50%;top:100%;width:2px;height:20px;background:rgba(0,0,0,.35)}
.fg--w-pick .pk--sign{border-radius:12px;border:4px solid #fff;outline:4px solid var(--b,var(--c1));box-shadow:0 7px 0 rgba(0,0,0,.2)}
.fg--w-pick .pk--sign::after{content:"";position:absolute;left:50%;top:100%;width:8px;height:18px;margin-left:-4px;background:#7b4a2d;z-index:-1}
.fg--w-pick .pk--bell{border-radius:50% 50% 14px 14px / 70% 70% 14px 14px;min-height:88px;box-shadow:inset -6px -8px 0 rgba(0,0,0,.14),0 5px 0 rgba(0,0,0,.18);transform-origin:50% 0}
.fg--w-pick .pk--bell::after{content:"";position:absolute;left:50%;top:100%;width:14px;height:14px;margin-left:-7px;margin-top:-2px;border-radius:50%;background:var(--ink,#3a2e57)}
.fg--w-pick .pk--coin{border-radius:50%;width:92px;height:92px;padding:0;background:radial-gradient(circle at 35% 30%,#fff4b8,color-mix(in srgb,var(--b,#e0a31a) 45%,#fff4b8));border:5px solid rgba(0,0,0,.22);color:#4f3600;text-shadow:none;box-shadow:0 6px 0 rgba(0,0,0,.2)}
.fg--w-pick .pk--bubble{border-radius:50%;width:94px;height:94px;padding:0;background:radial-gradient(circle at 32% 28%,#fff 0 8%,color-mix(in srgb,var(--b) 35%,white) 9% 60%,color-mix(in srgb,var(--b) 50%,white) 100%);color:var(--ink,#3a2e57);text-shadow:none;border:3px solid color-mix(in srgb,var(--b) 60%,black);box-shadow:0 5px 0 rgba(0,0,0,.14)}
.fg--w-pick .pk--crystal{clip-path:polygon(50% 0,100% 28%,86% 100%,14% 100%,0 28%);min-width:96px;min-height:98px;padding:1rem .6rem .4rem;background:linear-gradient(160deg,color-mix(in srgb,var(--b) 65%,black),color-mix(in srgb,var(--b) 50%,black))}
.fg--w-pick .pk--tiles{border-radius:14px;box-shadow:0 5px 0 rgba(0,0,0,.2);animation:none;min-width:70px;font-size:2rem}
.fg--w-pick .pk-lead{font-size:2rem;align-self:center}
.fg--w-pick .pk-pic{display:flex;justify-content:center;width:100%}
@keyframes pk-float{0%,100%{transform:translateY(0) rotate(-2deg)}50%{transform:translateY(-10px) rotate(2deg)}}
@keyframes pk-hit{40%{transform:scale(1.35)}100%{transform:scale(0);opacity:0}}
`;

/** Pick: the answers float, hang as signs, ring as bells, spin as coins ... by the country's style; tap the right one. */
export function PickGame({ scene, outcome, onAnswer }: SceneRendererProps<PickData>) {
  useGameStyles("w-pictures", PICTURE_CSS);
  useGameStyles("w-pick", PICK_CSS);
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [hit, setHit] = useState<string | null>(null);
  const { picture, skin, ui } = scene;
  const style = scene.layout === "tiles" ? "tiles" : skin.style;
  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-pick">
      {picture !== undefined && (
        <div className="pk-pic">
          <PictureView picture={picture} />
        </div>
      )}
      <div className="pk-sky" role="group" aria-label={ui["title"]}>
        {scene.lead !== undefined && scene.layout === "tiles" && (
          <span className="pk-lead" aria-hidden="true">
            {scene.lead}
          </span>
        )}
        {scene.options.map((o, i) => (
          <button
            key={o.id}
            type="button"
            className={`pk pk--${style}${hit === o.id ? " hit" : ""}`}
            style={{ "--b": COLORS[(i + skin.c1.length) % COLORS.length], "--dur": `${2.6 + (i % 3) * 0.5}s`, "--del": `${-i * 0.7}s` } as CSSProperties}
            disabled={locked}
            aria-label={o.label}
            onClick={() => {
              setHit(o.id);
              send(o.id);
            }}
          >
            {o.label}
          </button>
        ))}
      </div>
    </GameShell>
  );
}

/**
 * After the activated button leaves the page (or goes disabled) keyboard focus would drop to the body, so the games ask
 * for it back: `focusLater(id)` picks the button with that data-id, `focusLater("")` the first enabled one, and
 * `find` may resolve any other target (the Go button).
 */
function useRefocus(find: (target: string) => HTMLElement | null | undefined): (target: string) => void {
  const want = useRef<string | null>(null);
  useEffect(() => {
    if (want.current === null) return;
    const target = want.current;
    want.current = null;
    find(target)?.focus();
  });
  return (target) => {
    want.current = target;
  };
}

/** The enabled button of `root` with data-id `id` ("" = the first enabled one). */
function pick(root: HTMLElement | null, id: string): HTMLElement | undefined {
  const all = Array.from(root?.querySelectorAll<HTMLElement>("button:not(:disabled)") ?? []);
  return id === "" ? all[0] : all.find((b) => b.dataset["id"] === id);
}

export const SORT_CSS = `
.fg--w-sort .so-bins{display:flex;gap:.7rem;width:100%;justify-content:center;flex-wrap:wrap}
.fg--w-sort .so-bin{position:relative;flex:1 1 140px;max-width:220px;min-height:112px;padding:.5rem;border:4px dashed var(--c1);border-radius:16px;background:color-mix(in srgb,var(--c1) 8%,white);color:var(--ink);display:flex;flex-direction:column;align-items:center;gap:.25rem}
.fg--w-sort .so-bin:has(.so-drop:not(:disabled)):hover{background:color-mix(in srgb,var(--c1) 20%,white)}
.fg--w-sort .so-drop{display:flex;flex-direction:column;align-items:center;gap:.25rem;padding:0;border:0;background:none;color:inherit;font:inherit;cursor:pointer}
.fg--w-sort .so-drop:disabled{cursor:default}
.fg--w-sort .so-drop::after{content:"";position:absolute;inset:0;border-radius:12px}
.fg--w-sort .so-drop:focus-visible{outline:none}
.fg--w-sort .so-drop:focus-visible::after{outline:4px solid var(--ink);outline-offset:2px}
.fg--w-sort .so-bin b{font-size:1.05rem}
.fg--w-sort .so-bin .ic{font-size:1.8rem}
.fg--w-sort .so-in{position:relative;z-index:1;display:flex;flex-wrap:wrap;gap:.25rem;justify-content:center}
.fg--w-sort .so-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.fg--w-sort .so-chip{min-height:32px;padding:.1rem .55rem;border:0;border-radius:999px;background:color-mix(in srgb,var(--c1) 65%,black);color:#fff;font:inherit;font-weight:800;font-size:.95rem;cursor:pointer;animation:fg-pop .3s ease}
.fg--w-sort .so-chip:disabled{cursor:default}
.fg--w-sort .so-pile{display:flex;flex-wrap:wrap;gap:.6rem;justify-content:center;min-height:64px}
.fg--w-sort .so-card{min-width:70px;min-height:56px;padding:.2rem .8rem;border:3px solid var(--ink);border-radius:12px;background:#fff;color:var(--ink);font:inherit;font-size:1.2rem;font-weight:800;cursor:pointer;box-shadow:0 5px 0 rgba(0,0,0,.18)}
.fg--w-sort .so-card[aria-pressed="true"]{background:color-mix(in srgb,var(--c1) 65%,black);color:#fff;transform:translateY(-6px) scale(1.06)}
`;

/** Sort: tap a card, then the bin it belongs in. */
export function SortGame({ scene, outcome, onAnswer }: SceneRendererProps<SortData>) {
  useGameStyles("w-sort", SORT_CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [placed, setPlaced] = useState<Record<string, string>>({});
  const [held, setHeld] = useState<string | null>(null);
  const { items, bins, skin, ui } = scene;
  const pile = items.filter((i) => placed[i.id] === undefined);
  const labelOf = new Map(items.map((i) => [i.id, i.label]));
  const pileRef = useRef<HTMLDivElement>(null);
  const uid = useId();
  const focusLater = useRefocus((id) => pick(pileRef.current, id));

  const drop = (bin: string) => {
    if (held === null || locked) return;
    const next = { ...placed, [held]: bin };
    setPlaced(next);
    setHeld(null);
    focusLater("");
    announce(`${labelOf.get(held)} → ${bins.find((b) => b.id === bin)?.label}`);
    if (Object.keys(next).length === items.length) send(items.map((i) => `${i.id}=${next[i.id]}`).join(","));
  };

  /** Puts a placed card back on the pile so a wrong tap can be fixed. */
  const takeBack = (id: string) => {
    if (locked) return;
    const rest = { ...placed };
    delete rest[id];
    setPlaced(rest);
    focusLater(id);
    announce(`${ui["undo"] ?? ""} ${labelOf.get(id)}`.trim());
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-sort">
      <div className="so-pile" role="group" aria-label={ui["pile"]} ref={pileRef}>
        {pile.map((it) => (
          <button key={it.id} type="button" className="so-card" data-id={it.id} aria-pressed={held === it.id} disabled={locked} onClick={() => setHeld(held === it.id ? null : it.id)}>
            {it.label}
          </button>
        ))}
      </div>
      <p className="fg-hint">{held === null ? ui["pickCard"] : ui["pickBin"]}</p>
      <div className="so-bins">
        {bins.map((b) => {
          const inside = items.filter((i) => placed[i.id] === b.id);
          const inId = `${uid}-${b.id}`;
          return (
            <div key={b.id} className="so-bin">
              <button
                type="button"
                className="so-drop"
                disabled={locked || held === null}
                aria-label={`${ui["bin"]} ${b.label}`}
                aria-describedby={inside.length > 0 ? inId : undefined}
                onClick={() => drop(b.id)}
              >
                <span className="ic" aria-hidden="true">
                  {b.icon}
                </span>
                <b>{b.label}</b>
              </button>
              <span id={inId} className="so-sr">
                {inside.map((i) => i.label).join(", ")}
              </span>
              <span className="so-in">
                {inside.map((i) => (
                  <button key={i.id} type="button" className="so-chip" disabled={locked} aria-label={`${ui["undo"] ?? ""} ${i.label}`.trim()} onClick={() => takeBack(i.id)}>
                    {i.label}
                  </button>
                ))}
              </span>
            </div>
          );
        })}
      </div>
      {region}
    </GameShell>
  );
}

export const ORDER_CSS = `
.fg--w-order .od-track{display:flex;align-items:flex-end;gap:6px;width:100%;min-height:92px;padding:.4rem .4rem .8rem;border-bottom:8px solid var(--ink);overflow-x:auto}
.fg--w-order .od-lead{font-size:2.6rem;animation:od-chug .6s ease-in-out infinite alternate}
.fg--w-order .od-car{min-width:64px;min-height:64px;padding:0 .5rem;border:3px solid var(--ink);border-radius:12px 12px 6px 6px;background:color-mix(in srgb,var(--c1) 65%,black);color:#fff;font:inherit;font-size:1.2rem;font-weight:800;display:grid;place-items:center;cursor:pointer;box-shadow:0 5px 0 rgba(0,0,0,.2);animation:od-in .45s cubic-bezier(.3,1.5,.5,1)}
.fg--w-order .od-yard{display:flex;flex-wrap:wrap;gap:.7rem;justify-content:center;min-height:70px}
.fg--w-order .od-free{min-width:64px;min-height:64px;padding:0 .5rem;border:3px solid var(--ink);border-radius:12px;background:#fff;color:var(--ink);font:inherit;font-size:1.2rem;font-weight:800;cursor:pointer;box-shadow:0 5px 0 rgba(0,0,0,.2)}
.fg--w-order .od-free:hover:not(:disabled){transform:translateY(-6px)}
.fg--w-order .od-actions{display:flex;gap:.8rem;flex-wrap:wrap;justify-content:center}
.fg--w-order .od-reset{min-height:48px;padding:.3rem 1.2rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
@keyframes od-in{from{transform:translateX(120px) scale(.7);opacity:0}}
@keyframes od-chug{to{transform:translateY(-3px)}}
`;

/** Order: tap the cards one by one so the vehicle is loaded in order. */
export function OrderGame({ scene, outcome, onAnswer }: SceneRendererProps<OrderData>) {
  useGameStyles("w-order", ORDER_CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [line, setLine] = useState<string[]>([]);
  const { items, skin, ui } = scene;
  const byId = new Map(items.map((i) => [i.id, i]));
  const free = items.filter((i) => !line.includes(i.id));
  const yardRef = useRef<HTMLDivElement>(null);
  const goRef = useRef<HTMLButtonElement>(null);
  const focusLater = useRefocus((id) => (id === "go" ? goRef.current : pick(yardRef.current, id)));
  return (
    <GameShell skin={skin} title={scene.dir === "asc" ? (ui["asc"] ?? "") : (ui["desc"] ?? "")} outcome={outcome} ui={ui} game="w-order">
      <div className="od-track" role="group" aria-label={ui["title"]}>
        <span className="od-lead" aria-hidden="true">
          {skin.vehicle}
        </span>
        {line.map((id) => (
          <button
            key={id}
            type="button"
            className="od-car"
            disabled={locked}
            aria-label={`${ui["undo"] ?? ""} ${byId.get(id)!.label}`.trim()}
            onClick={() => {
              setLine(line.filter((l) => l !== id));
              focusLater(id);
              announce(`${ui["undo"] ?? ""} ${byId.get(id)!.label}`.trim());
            }}
          >
            {byId.get(id)!.label}
          </button>
        ))}
      </div>
      <div className="od-yard" role="group" aria-label={ui["yard"]} ref={yardRef}>
        {free.map((it) => (
          <button
            key={it.id}
            type="button"
            className="od-free"
            data-id={it.id}
            disabled={locked}
            onClick={() => {
              setLine([...line, it.id]);
              focusLater(free.length === 1 ? "go" : (free.find((f) => f.id !== it.id)?.id ?? ""));
              announce(`${line.length + 1}: ${it.label}`);
            }}
          >
            {it.label}
          </button>
        ))}
      </div>
      <div className="od-actions">
        <button type="button" className="od-reset" disabled={locked || line.length === 0} onClick={() => {
          setLine([]);
          focusLater("");
        }}>
          {ui["reset"]}
        </button>
        <button type="button" className="fg-go" ref={goRef} disabled={locked || free.length > 0} onClick={() => send(line.join(","))}>
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}

export const CATCH_CSS = `
.fg--w-catch .ca-sea{display:flex;flex-wrap:wrap;gap:.7rem 1rem;justify-content:center;width:100%}
.fg--w-catch .ca-item{min-width:72px;min-height:60px;padding:.2rem .8rem;border:3px solid var(--c1);border-radius:16px;background:#fff;color:var(--ink);font:inherit;font-size:1.2rem;font-weight:800;cursor:pointer;box-shadow:0 5px 0 rgba(0,0,0,.16);animation:ca-bob var(--dur,2.6s) ease-in-out infinite;animation-delay:var(--del,0s)}
.fg--w-catch .ca-item[aria-pressed="true"]{background:color-mix(in srgb,var(--c1) 65%,black);color:#fff;animation:none;transform:scale(1.08)}
.fg--w-catch .ca-count{font-weight:800}
@keyframes ca-bob{50%{transform:translateY(-8px)}}
`;

/** Catch: tap every item that matches, then say Done. */
export function CatchGame({ scene, outcome, onAnswer }: SceneRendererProps<CatchData>) {
  useGameStyles("w-catch", CATCH_CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [caught, setCaught] = useState<string[]>([]);
  const { items, skin, ui } = scene;
  const toggle = (id: string) => {
    const next = caught.includes(id) ? caught.filter((c) => c !== id) : [...caught, id];
    setCaught(next);
    announce(`${next.length} ${ui["caught"]}`);
  };
  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-catch">
      <p className="fg-hint">
        {ui["catch"]} <b>{scene.target}</b>
      </p>
      <div className="ca-sea" role="group" aria-label={ui["title"]}>
        {items.map((it, i) => (
          <button
            key={it.id}
            type="button"
            className="ca-item"
            aria-pressed={caught.includes(it.id)}
            disabled={locked}
            style={{ "--dur": `${2.2 + (i % 4) * 0.4}s`, "--del": `${-i * 0.5}s` } as CSSProperties}
            onClick={() => toggle(it.id)}
          >
            {it.label}
          </button>
        ))}
      </div>
      <p className="ca-count" aria-hidden="true">
        {caught.length} {ui["caught"]}
      </p>
      <button type="button" className="fg-go" disabled={locked} onClick={() => send([...caught].sort().join(","))}>
        {ui["done"]}
      </button>
      {region}
    </GameShell>
  );
}

const DUEL_CSS = `
.fg--w-duel .du-ring{display:flex;gap:.8rem;width:100%;justify-content:center;align-items:stretch;flex-wrap:wrap}
.fg--w-duel .du-card{flex:1 1 140px;max-width:230px;min-height:140px;padding:.6rem;border:4px solid var(--c1);border-radius:18px;background:#fff;color:var(--ink);font:inherit;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.4rem;box-shadow:0 6px 0 rgba(0,0,0,.16)}
.fg--w-duel .du-card:hover:not(:disabled){transform:translateY(-4px) rotate(-1deg);background:color-mix(in srgb,var(--c1) 10%,white)}
.fg--w-duel .du-card b{font-family:var(--font-display,inherit);font-size:clamp(1.5rem,6vw,2.2rem)}
.fg--w-duel .du-vs{align-self:center;font-weight:900;font-size:1.3rem;color:var(--c1)}
.fg--w-duel .du-eq{min-height:52px;padding:.3rem 1.4rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
`;

/** Duel: two cards face off; tap the bigger (or smaller) one. */
export function DuelGame({ scene, outcome, onAnswer }: SceneRendererProps<DuelData>) {
  useGameStyles("w-pictures", PICTURE_CSS);
  useGameStyles("w-duel", DUEL_CSS);
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { a, b, skin, ui } = scene;
  const card = (side: "a" | "b", c: DuelData["a"]) => (
    <button type="button" className="du-card" disabled={locked} aria-label={c.label} onClick={() => send(side)}>
      {c.picture !== undefined && <PictureView picture={c.picture} />}
      <b>{c.label}</b>
    </button>
  );
  return (
    <GameShell skin={skin} title={scene.ask === "bigger" ? (ui["bigger"] ?? "") : (ui["smaller"] ?? "")} outcome={outcome} ui={ui} game="w-duel">
      <div className="du-ring">
        {card("a", a)}
        <span className="du-vs" aria-hidden="true">
          VS
        </span>
        {card("b", b)}
      </div>
      {scene.allowEqual && (
        <button type="button" className="du-eq" disabled={locked} onClick={() => send("eq")}>
          {ui["same"]}
        </button>
      )}
    </GameShell>
  );
}
