import { registerScene } from "@learncoreskills/activity-ui";

import { FractionGameScene } from "./scenes/fractopia/games/FractionGameScene.js";
import type { FractionGameScene as FractionGameData } from "./scenes/fractopia/games/types.js";
import { FractionRulerScene } from "./scenes/fractopia/FractionRulerScene.js";
import { FractionSliceScene } from "./scenes/fractopia/FractionSliceScene.js";
import { FractionWallScene } from "./scenes/fractopia/FractionWallScene.js";
import type { FractionRulerScene as FractionRulerData, FractionSliceScene as FractionSliceData, FractionWallScene as FractionWallData } from "./scenes/fractopia/types.js";
import type { WorldGameScene as WorldGameData } from "./scenes/world/types.js";
import { WorldGameScene } from "./scenes/world/WorldGameScene.js";
import { NumberLineScene } from "./scenes/NumberLineScene.js";
import { NumeralCompareScene } from "./scenes/NumeralCompareScene.js";
import { NumeralTraceScene } from "./scenes/NumeralTraceScene.js";
import { OrdinalQueueScene } from "./scenes/OrdinalQueueScene.js";
import type {
  NumberLineScene as NumberLineData,
  NumeralCompareScene as NumeralCompareData,
  NumeralTraceScene as NumeralTraceData,
  OrdinalQueueScene as OrdinalQueueData,
} from "./scenes/types.js";

// Number scenes register themselves with the app's scene host (079): the app keeps only the generic
// registry and holds no number knowledge. Imported for its side effect from src/index.ts.
// A number line in +1/-1 hop mode is tap-gated: the answer unlocks after the hop.
registerScene<NumberLineData>("number-line", NumberLineScene, { gated: (scene) => scene.hop !== undefined });
registerScene<NumeralTraceData>("numeral-trace", NumeralTraceScene, { answering: true });
registerScene<OrdinalQueueData>("ordinal-queue", OrdinalQueueScene, { answering: true });
registerScene<NumeralCompareData>("numeral-compare", NumeralCompareScene, { answering: true });

// Fractopia (the Fractions world): pizza slicer, fraction wall and fraction ruler. Each answers inside the
// scene except in its picture-only `show` mode, where the question's options answer it.
registerScene<FractionSliceData>("fraction-slice", FractionSliceScene, { answering: (scene) => scene.mode !== "show" });
registerScene<FractionWallData>("fraction-wall", FractionWallScene, { answering: (scene) => scene.mode !== "show" });
registerScene<FractionRulerData>("fraction-ruler", FractionRulerScene, { answering: (scene) => scene.mode === "place" });

// Fractopia mini-games: ten game mechanics behind one scene type; each answers inside the scene.
registerScene<FractionGameData>("fraction-game", FractionGameScene, { answering: true });

// World mini-games (083): nine mechanics behind one scene type for the non-fraction worlds; each answers inside the scene.
registerScene<WorldGameData>("world-game", WorldGameScene, { answering: true });
