import type { SceneRendererProps } from "@learncoreskills/activity-ui";

import { BalloonPopGame } from "./BalloonPopGame.js";
import { SignWriteGame } from "./SignWriteGame.js";
import { SliceFixGame } from "./SliceFixGame.js";
import { FlipPairGame } from "./FlipPairGame.js";
import { BrickBuilderGame } from "./BrickBuilderGame.js";
import { BuildPartGame } from "./BuildPartGame.js";
import { CakeCheckGame } from "./CakeCheckGame.js";
import { CakeDuelGame } from "./CakeDuelGame.js";
import { CoinSwapGame } from "./CoinSwapGame.js";
import { StoneNamesGame } from "./StoneNamesGame.js";
import { CutterPickGame } from "./CutterPickGame.js";
import { PairOffGame } from "./PairOffGame.js";
import { RingGroupsGame } from "./RingGroupsGame.js";
import { DoorPaintGame } from "./DoorPaintGame.js";
import { FairInspectorGame } from "./FairInspectorGame.js";
import { FoldFlatGame } from "./FoldFlatGame.js";
import { FrogHopGame } from "./FrogHopGame.js";
import { HalfBasketsGame } from "./HalfBasketsGame.js";
import { LineCutterGame } from "./LineCutterGame.js";
import { MissingPlateGame } from "./MissingPlateGame.js";
import { OrderTrainGame } from "./OrderTrainGame.js";
import { OvenMachineGame } from "./OvenMachineGame.js";
import { PizzaBoxGame } from "./PizzaBoxGame.js";
import { PizzaChefGame } from "./PizzaChefGame.js";
import { QuarterFoldGame } from "./QuarterFoldGame.js";
import { ShareCrewGame } from "./ShareCrewGame.js";
import { ShareSortGame } from "./ShareSortGame.js";
import { StripStackGame } from "./StripStackGame.js";
import { ToyDealGame } from "./ToyDealGame.js";
import { TrackLabelsGame } from "./TrackLabelsGame.js";
import { TreatCatchGame } from "./TreatCatchGame.js";
import type { FractionGameScene as Data } from "./types.js";
import { WobblyCutGame } from "./WobblyCutGame.js";

/** One scene type for every Fractopia mini-game; `scene.game` picks the mechanic. */
export function FractionGameScene(props: SceneRendererProps<Data>) {
  const { scene } = props;
  switch (scene.game) {
    case "build-part":
      return <BuildPartGame {...props} scene={scene} />;
    case "pair-off":
      return <PairOffGame {...props} scene={scene} />;
    case "ring-groups":
      return <RingGroupsGame {...props} scene={scene} />;
    case "track-labels":
      return <TrackLabelsGame {...props} scene={scene} />;
    case "stone-names":
      return <StoneNamesGame {...props} scene={scene} />;
    case "coin-swap":
      return <CoinSwapGame {...props} scene={scene} />;
    case "strip-stack":
      return <StripStackGame {...props} scene={scene} />;
    case "door-paint":
      return <DoorPaintGame {...props} scene={scene} />;
    case "slice-fix":
      return <SliceFixGame {...props} scene={scene} />;
    case "sign-write":
      return <SignWriteGame {...props} scene={scene} />;
    case "flip-pair":
      return <FlipPairGame {...props} scene={scene} />;
    case "cutter-pick":
      return <CutterPickGame {...props} scene={scene} />;
    case "share-sort":
      return <ShareSortGame {...props} scene={scene} />;
    case "wobbly-cut":
      return <WobblyCutGame {...props} scene={scene} />;
    case "line-cutter":
      return <LineCutterGame {...props} scene={scene} />;
    case "missing-plate":
      return <MissingPlateGame {...props} scene={scene} />;
    case "toy-deal":
      return <ToyDealGame {...props} scene={scene} />;
    case "pizza-box":
      return <PizzaBoxGame {...props} scene={scene} />;
    case "quarter-fold":
      return <QuarterFoldGame {...props} scene={scene} />;
    case "half-baskets":
      return <HalfBasketsGame {...props} scene={scene} />;
    case "fold-flat":
      return <FoldFlatGame {...props} scene={scene} />;
    case "cake-check":
      return <CakeCheckGame {...props} scene={scene} />;
    case "pizza-chef":
      return <PizzaChefGame {...props} scene={scene} />;
    case "fair-inspector":
      return <FairInspectorGame {...props} scene={scene} />;
    case "frog-hop":
      return <FrogHopGame {...props} scene={scene} />;
    case "cake-duel":
      return <CakeDuelGame {...props} scene={scene} />;
    case "treat-catch":
      return <TreatCatchGame {...props} scene={scene} />;
    case "share-crew":
      return <ShareCrewGame {...props} scene={scene} />;
    case "order-train":
      return <OrderTrainGame {...props} scene={scene} />;
    case "brick-builder":
      return <BrickBuilderGame {...props} scene={scene} />;
    case "oven-machine":
      return <OvenMachineGame {...props} scene={scene} />;
    case "balloon-pop":
      return <BalloonPopGame {...props} scene={scene} />;
  }
}
