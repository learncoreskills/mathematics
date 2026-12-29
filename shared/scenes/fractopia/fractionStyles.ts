import { useEffect } from "react";

const STYLE_ID = "fractopia-scene-styles";

/** The bakery look of the Fractopia boards; injected once so the boards work in any host (no stylesheet to ship). */
export const FRACTION_CSS = `
.frac{--f1:#e8553a;--f2:#ffe3d6;--cheese:#ffd36b;--crust:#d98c3f;--ink:#3a2e57;display:flex;flex-direction:column;align-items:center;gap:.9rem;padding:.5rem;font-family:var(--font-body,system-ui,sans-serif);color:var(--ink)}
.frac-wholes{display:flex;flex-wrap:wrap;gap:1rem;justify-content:center}
.frac-pizza{width:min(44vw,210px);height:auto;filter:drop-shadow(0 6px 0 rgba(0,0,0,.14))}
.frac-pizza .sl{fill:var(--cheese);stroke:#fff;stroke-width:3;transition:fill .15s}
.frac-pizza .sl--on{fill:var(--f1)}
.frac-pizza .crust{fill:none;stroke:var(--crust);stroke-width:7}
.frac-pizza g[role=button]{cursor:pointer}
.frac-pizza g[role=button]:focus-visible .sl{stroke:var(--ink);stroke-width:5}
.frac-bar{display:flex;width:min(86vw,420px);height:78px;border-radius:14px;overflow:hidden;border:4px solid #7b4a2d;box-shadow:0 6px 0 rgba(0,0,0,.18);background:#7b4a2d;gap:3px}
.frac-bar>*{flex:var(--w,1) 1 0;border:0;padding:0;background:#fff1d6;font:inherit;display:grid;place-items:center;transition:background .15s}
.frac-bar .sl--on{background:var(--f1)}
.frac-bar button{cursor:pointer;min-width:34px}
.frac-bar button:focus-visible{outline:4px solid var(--ink);outline-offset:-4px}
.frac-emoji{font-size:1.6rem}
.frac-stepper{display:flex;align-items:center;gap:1rem}
.frac-stepper output{font-family:var(--font-display,inherit);font-size:2rem;min-width:3ch;text-align:center}
.frac-step{width:56px;height:56px;border-radius:50%;border:0;background:var(--f1);color:#fff;font-size:2rem;font-weight:800;cursor:pointer;box-shadow:0 5px 0 #b8381f}
.frac-step:disabled{opacity:.4;cursor:default}
.frac-done{min-height:56px;padding:.5rem 1.6rem;border:0;border-radius:999px;background:linear-gradient(135deg,var(--f1),#b8381f);color:#fff;font-size:1.2rem;font-weight:800;cursor:pointer;box-shadow:0 5px 0 #8a2713}
.frac-done:disabled{opacity:.45;cursor:default}
.frac-wall{display:flex;flex-direction:column;gap:6px;width:min(92vw,520px)}
.frac-row{display:flex;gap:3px;align-items:stretch}
.frac-row>.rl{flex:0 0 2.2rem;display:grid;place-items:center;font-weight:800;font-size:.95rem;opacity:.7}
.frac-brick{flex:1 1 0;min-height:44px;border:0;border-radius:8px;background:#fff;box-shadow:inset 0 -4px 0 rgba(0,0,0,.13);font:inherit;font-weight:800;font-size:.9rem;color:var(--ink);display:grid;place-items:center;padding:0}
.frac-wall .r0 .frac-brick{background:#ffe3a3}.frac-wall .r1 .frac-brick{background:#ffd0e6}.frac-wall .r2 .frac-brick{background:#d4ecff}.frac-wall .r3 .frac-brick{background:#d5f5d0}.frac-wall .r4 .frac-brick{background:#e6dbff}.frac-wall .r5 .frac-brick{background:#ffd9c4}
.frac-wall .frac-brick.a{background:var(--f1);color:#fff}.frac-wall .frac-brick.b{background:#2fa84f;color:#fff}
button.frac-brick{cursor:pointer}
button.frac-brick:focus-visible{outline:4px solid var(--ink)}
.frac-cmp{display:flex;flex-direction:column;gap:.8rem;width:min(92vw,520px)}
.frac-cmpbar{display:flex;align-items:center;gap:.7rem;border:4px solid transparent;border-radius:16px;background:#fff;padding:.5rem;cursor:pointer;font:inherit;color:var(--ink);box-shadow:0 5px 0 rgba(0,0,0,.14)}
.frac-cmpbar:disabled{cursor:default}
.frac-cmpbar:focus-visible{outline:4px solid var(--ink)}
.frac-cmpbar.right{border-color:#2fa84f;background:#e6f9e8}
.frac-cmpbar .lbl{flex:0 0 3.6rem;font-family:var(--font-display,inherit);font-size:1.5rem;text-align:center}
.frac-cmpbar .bar{flex:1;display:flex;gap:3px;height:44px}
.frac-cmpbar .bar i{flex:1;border-radius:6px;background:#ffe9c9}
.frac-cmpbar .bar i.on{background:var(--f1)}
.frac-ruler{width:min(94vw,640px);overflow-x:auto;padding:1.2rem .8rem .4rem}
.frac-line{position:relative;height:96px;min-width:var(--minw,320px)}
.frac-axis{position:absolute;left:0;right:0;top:56px;height:6px;border-radius:3px;background:#7b4a2d}
.frac-tick{position:absolute;top:44px;width:44px;margin-left:-22px;height:60px;border:0;background:transparent;display:flex;flex-direction:column;align-items:center;font:inherit;color:var(--ink);padding:0}
.frac-tick::before{content:"";width:3px;height:var(--th,14px);background:#7b4a2d;border-radius:2px}
.frac-tick span{font-size:.85rem;font-weight:800;margin-top:2px}
button.frac-tick{cursor:pointer}
button.frac-tick:focus-visible{outline:3px solid var(--ink);border-radius:8px}
button.frac-tick.sel::before{background:var(--f1);width:5px}
.frac-pal{position:absolute;top:0;width:40px;margin-left:-20px;font-size:2rem;text-align:center;transition:left .35s cubic-bezier(.3,1.6,.5,1)}
.frac--celebrate .frac-pizza,.frac--celebrate .frac-bar{animation:frac-pop .5s ease}
@keyframes frac-pop{50%{transform:scale(1.06) rotate(-1.5deg)}}
@media (prefers-reduced-motion:reduce){.frac *{animation:none!important;transition:none!important}}
`;

export function useFractionStyles(): void {
  useEffect(() => {
    if (document.getElementById(STYLE_ID) !== null) return;
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = FRACTION_CSS;
    document.head.appendChild(style);
  }, []);
}
