import type { SceneRendererProps } from "@learncoreskills/activity-ui";

import { AshoreGame } from "./AshoreGame.js";
import { BarrelGame } from "./BarrelGame.js";
import { BeadsGame } from "./BeadGame.js";
import { CoconutRaftGame } from "./CoconutRaftGame.js";
import { BubbleTrailGame } from "./BubbleTrailGame.js";
import { NextDoorGame } from "./NextDoorGame.js";
import { OneStoneGame } from "./OneStoneGame.js";
import { FrogBackGame } from "./FrogBackGame.js";
import { BridgeHopGame } from "./BridgeHopGame.js";
import { TagBasketsGame } from "./TagBasketsGame.js";
import { EvenUpGame } from "./EvenUpGame.js";
import { SayTrayGame } from "./SayTrayGame.js";
import { ShowHowGame } from "./ShowHowGame.js";
import { PartyCupsGame } from "./PartyCupsGame.js";
import { KitCheckGame } from "./KitCheckGame.js";
import { BridgeGame } from "./BridgeGame.js";
import { WontFitGame } from "./WontFitGame.js";
import { DealOutGame } from "./DealOutGame.js";
import { FairStampGame } from "./FairStampGame.js";
import { PartyBagsGame } from "./PartyBagsGame.js";
import { TeenTrainGame } from "./TeenTrainGame.js";
import { LeafDucksGame } from "./LeafDucksGame.js";
import { MarbleBagGame } from "./MarbleBagGame.js";
import { ClockGame,HopGame, KeypadGame, TrayGame } from "./BuildGames.js";
import { CatchGame, DuelGame, OrderGame, PickGame, SortGame } from "./ChoiceGames.js";
import { CoupleGame } from "./CoupleGame.js";
import { CrittersGame } from "./CrittersGame.js";
import { ToyBinsGame } from "./ToyBinsGame.js";
import { DubGame } from "./DubGame.js";
import { EchoGame } from "./EchoGame.js";
import { BottleStoryGame } from "./BottleStoryGame.js";
import { FibFactGame } from "./FibFactGame.js";
import { ClipGuessGame } from "./ClipGuessGame.js";
import { BigUnitGame } from "./BigUnitGame.js";
import { BalanceSayGame } from "./BalanceSayGame.js";
import { CubeBalanceGame } from "./CubeBalanceGame.js";
import { PourShowGame } from "./PourShowGame.js";
import { MysteryParcelGame } from "./MysteryParcelGame.js";
import { WeighOffGame } from "./WeighOffGame.js";
import { ClueLineupGame } from "./ClueLineupGame.js";
import { WillItFitGame } from "./WillItFitGame.js";
import { HelperStickGame } from "./HelperStickGame.js";
import { CubeCountGame } from "./CubeCountGame.js";
import { CubePathGame } from "./CubePathGame.js";
import { MindGapGame } from "./MindGapGame.js";
import { SpellShapeGame } from "./SpellShapeGame.js";
import { RowsEvenGame } from "./RowsEvenGame.js";
import { ShapeCartGame } from "./ShapeCartGame.js";
import { TriRepairGame } from "./TriRepairGame.js";
import { SplitterGame } from "./SplitterGame.js";
import { SolidBagGame } from "./SolidBagGame.js";
import { LabelFixGame } from "./LabelFixGame.js";
import { PenCopyGame } from "./PenCopyGame.js";
import { RoadSortGame } from "./RoadSortGame.js";
import { PathBuildGame } from "./PathBuildGame.js";
import { RulerBridgeGame } from "./RulerBridgeGame.js";
import { StringTightGame } from "./StringTightGame.js";
import { SolidRainGame } from "./SolidRainGame.js";
import { TurnFitGame } from "./TurnFitGame.js";
import { TideHoopsGame } from "./TideHoopsGame.js";
import { FibFinderGame } from "./FibFinderGame.js";
import { GrowTilesGame } from "./GrowTilesGame.js";
import { TileOrderGame } from "./TileOrderGame.js";
import { CarrollCabinGame } from "./CarrollCabinGame.js";
import { HoopLassoGame } from "./HoopLassoGame.js";
import { MysteryHoopsGame } from "./MysteryHoopsGame.js";
import { OwnRuleGame } from "./OwnRuleGame.js";
import { PrintsGame } from "./PrintsGame.js";
import { StepDialGame } from "./StepDialGame.js";
import { DepotTrainGame } from "./DepotTrainGame.js";
import { TunnelWagonGame } from "./TunnelWagonGame.js";
import { BatCaveGame } from "./BatCaveGame.js";
import { KeyChestGame } from "./KeyChestGame.js";
import { FibGame } from "./FibGame.js";
import { FrogPondGame } from "./FrogPondGame.js";
import { ShutterGame } from "./ShutterGame.js";
import { TowerFrameGame } from "./TowerFrameGame.js";
import { TellFlashGame } from "./TellFlashGame.js";
import { MixupGame } from "./MixupGame.js";
import { CaravanGame } from "./CaravanGame.js";
import { SpotlightGame } from "./SpotlightGame.js";
import { TimeWordsGame } from "./TimeWordsGame.js";
import { SkyDialGame } from "./SkyDialGame.js";
import { SunMoonGame } from "./SunMoonGame.js";
import { CalCornerGame } from "./CalCornerGame.js";
import { DayDoorsGame } from "./DayDoorsGame.js";
import { HowLongGame } from "./HowLongGame.js";
import { DuneRaceGame } from "./DuneRaceGame.js";
import { DayStonesGame } from "./DayStonesGame.js";
import { WeekSongGame } from "./WeekSongGame.js";
import { TornPageGame } from "./TornPageGame.js";
import { HarbourScaleGame } from "./HarbourScaleGame.js";
import { TipCallGame } from "./TipCallGame.js";
import { BridgesGame } from "./BridgesGame.js";
import { SealSwimGame } from "./SealSwimGame.js";
import { DanceMakerGame } from "./DanceMakerGame.js";
import { TeddyStonesGame } from "./TeddyStonesGame.js";
import { RoboRunGame } from "./RoboRunGame.js";
import { NoteDriveGame } from "./NoteDriveGame.js";
import { MapGapGame } from "./MapGapGame.js";
import { CopyShelfGame } from "./CopyShelfGame.js";
import { TowerCopyGame } from "./TowerCopyGame.js";
import { StageGame } from "./StageGame.js";
import { ToyRoomGame } from "./ToyRoomGame.js";
import { WordBasketsGame } from "./WordBasketsGame.js";
import { BallDropGame } from "./BallDropGame.js";
import { NumTraceGame } from "./NumTraceGame.js";
import { TeenWriteGame } from "./TeenWriteGame.js";
import { HopChantGame } from "./HopChantGame.js";
import { TensStairsGame } from "./TensStairsGame.js";
import { DancePairsGame } from "./DancePairsGame.js";
import { FixPairsGame } from "./FixPairsGame.js";
import { LonelySockGame } from "./LonelySockGame.js";
import { GemDoorsGame } from "./GemDoorsGame.js";
import { PaintBoatsGame } from "./PaintBoatsGame.js";
import { DuckSignsGame } from "./DuckSignsGame.js";
import { RaceJudgeGame } from "./RaceJudgeGame.js";
import { LastTagGame } from "./LastTagGame.js";
import { DotSnapGame } from "./DotSnapGame.js";
import { FireflyFlashGame } from "./FireflyFlashGame.js";
import { ShellFlashGame } from "./ShellFlashGame.js";
import { TideCrabsGame } from "./TideCrabsGame.js";
import { NibblesGame } from "./NibblesGame.js";
import { SignBridgeGame } from "./SignBridgeGame.js";
import { SketchGame } from "./SketchGame.js";
import { HandsGame } from "./HandsGame.js";
import { SkyGateGame } from "./SkyGateGame.js";
import { TenFlashGame } from "./TenFlashGame.js";
import { StillSameGame } from "./StillSameGame.js";
import { EmptyBasketGame } from "./EmptyBasketGame.js";
import { ZeroGateGame } from "./ZeroGateGame.js";
import { NumberHuntGame } from "./NumberHuntGame.js";
import { NumberTagGame } from "./NumberTagGame.js";
import { CreekTwinsGame } from "./CreekTwinsGame.js";
import { PairUpGame } from "./PairUpGame.js";
import { MakeFairGame } from "./MakeFairGame.js";
import { MoreChuteGame } from "./MoreChuteGame.js";
import { PicnicGame } from "./PicnicGame.js";
import { FeedBowlGame } from "./FeedBowlGame.js";
import { LeaveBoatGame } from "./LeaveBoatGame.js";
import { CottageSortGame } from "./CottageSortGame.js";
import { TrickyRowsGame } from "./TrickyRowsGame.js";
import { TouchOnceGame } from "./TouchOnceGame.js";
import { RobotCountGame } from "./RobotCountGame.js";
import { FruitBasketGame } from "./FruitBasketGame.js";
import { CoinFreeGame } from "./CoinFreeGame.js";
import { CoinShopGame } from "./CoinShopGame.js";
import { CoinPairsGame } from "./CoinPairsGame.js";
import { CoinBeltGame } from "./CoinBeltGame.js";
import { NameMoneyGame } from "./NameMoneyGame.js";
import { CoinSwapGame } from "./CoinSwapGame.js";
import { CoinShelfGame } from "./CoinShelfGame.js";
import { CoinRaceGame } from "./CoinRaceGame.js";
import { ShopkeeperGame } from "./ShopkeeperGame.js";
import { StartLineGame } from "./StartLineGame.js";
import { LengthLadderGame } from "./LengthLadderGame.js";
import { SeesawGame } from "./SeesawGame.js";
import { SpringPadsGame } from "./SpringPadsGame.js";
import { WindyGame } from "./WindyGame.js";
import { TipJugGame } from "./TipJugGame.js";
import { CupMatchGame } from "./CupMatchGame.js";
import { ZoomToolGame } from "./ZoomToolGame.js";
import { ToolPairsGame } from "./ToolPairsGame.js";
import { FitMiddleGame } from "./FitMiddleGame.js";
import { ParcelParadeGame } from "./ParcelParadeGame.js";
import { SizeTrainGame } from "./SizeTrainGame.js";
import { JobDocksGame } from "./JobDocksGame.js";
import { WordWagonsGame } from "./WordWagonsGame.js";
import { GateSorterGame } from "./GateSorterGame.js";
import { FoldFlagGame } from "./FoldFlagGame.js";
import { ZoomFlashGame } from "./ZoomFlashGame.js";
import { PitPairsGame } from "./PitPairsGame.js";
import { DiceJumpGame } from "./DiceJumpGame.js";
import { TenRallyGame } from "./TenRallyGame.js";
import { TankFramesGame } from "./TankFramesGame.js";
import { MirrorDominoGame } from "./MirrorDominoGame.js";
import { UndoDoublerGame } from "./UndoDoublerGame.js";
import { NearDetectiveGame } from "./NearDetectiveGame.js";
import { DoubleBaysGame } from "./DoubleBaysGame.js";
import { TowerClimbGame } from "./TowerClimbGame.js";
import { GridCruiseGame } from "./GridCruiseGame.js";
import { LiftMoveGame } from "./LiftMoveGame.js";
import { HopSplitGame } from "./HopSplitGame.js";
import { LeapsGame } from "./LeapsGame.js";
import { BackHopGame } from "./BackHopGame.js";
import { CrateCrackGame } from "./CrateCrackGame.js";
import { TensTwinGame } from "./TensTwinGame.js";
import { FactGarageGame } from "./FactGarageGame.js";
import { GobblerGame } from "./GobblerGame.js";
import { ShapeBingoGame } from "./ShapeBingoGame.js";
import { SorterBoxGame } from "./SorterBoxGame.js";
import { MarchGateGame } from "./MarchGateGame.js";
import { ShapePosterGame } from "./ShapePosterGame.js";
import { ShapeRopesGame } from "./ShapeRopesGame.js";
import { ShapeStonesGame } from "./ShapeStonesGame.js";
import { OddShadowGame } from "./OddShadowGame.js";
import { WalkSidesGame } from "./WalkSidesGame.js";
import { PenSticksGame } from "./PenSticksGame.js";
import { BalloonsGame } from "./BalloonsGame.js";
import { LadybirdGame } from "./LadybirdGame.js";
import { NameTagsGame } from "./NameTagsGame.js";
import { SolidFlipGame } from "./SolidFlipGame.js";
import { SolidPondGame } from "./SolidPondGame.js";
import { FlatPostGame } from "./FlatPostGame.js";
import { StreetHuntGame } from "./StreetHuntGame.js";
import { TraceShapeGame } from "./TraceShapeGame.js";
import { SlideRampGame } from "./SlideRampGame.js";
import { TiltTrayGame } from "./TiltTrayGame.js";
import { TowerUpGame } from "./TowerUpGame.js";
import { JigFillGame } from "./JigFillGame.js";
import { SeaGlassGame } from "./SeaGlassGame.js";
import { SlideJoinGame } from "./SlideJoinGame.js";
import { HoopsGame } from "./HoopsGame.js";
import { FairTrucksGame } from "./FairTrucksGame.js";
import { GateGame } from "./GateGame.js";
import { LaundryGame } from "./LaundryGame.js";
import { LanternGame } from "./LanternGame.js";
import { LightsGame } from "./LightsGame.js";
import { MendGame } from "./MendGame.js";
import { GiftGame } from "./GiftGame.js";
import { ParadeGame } from "./ParadeGame.js";
import { BlockParadeGame } from "./BlockParadeGame.js";
import { OrderFillGame } from "./OrderFillGame.js";
import { RewindGame } from "./RewindGame.js";
import { PensGame } from "./PensGame.js";
import { TidyCartGame } from "./TidyCartGame.js";
import { ShoePairsGame } from "./ShoePairsGame.js";
import { GraphGardenGame } from "./GraphGardenGame.js";
import { SignsGame } from "./SignsGame.js";
import { JarGuessGame } from "./JarGuessGame.js";
import { ScoopGame } from "./ScoopGame.js";
import { TwinRocketsGame } from "./TwinRocketsGame.js";
import { DoubleLanesGame } from "./DoubleLanesGame.js";
import { SpliceGame } from "./SpliceGame.js";
import { StampGame } from "./StampGame.js";
import { RocketGame } from "./RocketGame.js";
import { CardLineGame } from "./CardLineGame.js";
import { CardGapGame } from "./CardGapGame.js";
import { TrackFixGame } from "./TrackFixGame.js";
import { CrownFixGame } from "./CrownFixGame.js";
import { BeatFishGame } from "./BeatFishGame.js";
import { CrocMouthGame } from "./CrocMouthGame.js";
import { SplitStickGame } from "./SplitStickGame.js";
import { TurtleRaftGame } from "./TurtleRaftGame.js";
import { TwoHandsGame } from "./TwoHandsGame.js";
import { SignFixGame } from "./SignFixGame.js";
import { StoryLinesGame } from "./StoryLinesGame.js";
import { SignboardGame } from "./SignboardGame.js";
import { FerryGame } from "./FerryGame.js";
import { TenTrayGame } from "./TenTrayGame.js";
import { ShellPopGame } from "./ShellPopGame.js";
import { FactFishGame } from "./FactFishGame.js";
import { FactCratesGame } from "./FactCratesGame.js";
import type { WorldGameScene as Data } from "./types.js";

/** One scene type for every world mini-game; `scene.game` picks the mechanic. */
export function WorldGameScene(props: SceneRendererProps<Data>) {
  const { scene } = props;
  switch (scene.game) {
    case "factfish":
      return <FactFishGame {...props} scene={scene} />;
    case "factcrates":
      return <FactCratesGame {...props} scene={scene} />;
    case "shellpop":
      return <ShellPopGame {...props} scene={scene} />;
    case "tentray":
      return <TenTrayGame {...props} scene={scene} />;
    case "ferry":
      return <FerryGame {...props} scene={scene} />;
    case "signboard":
      return <SignboardGame {...props} scene={scene} />;
    case "storylines":
      return <StoryLinesGame {...props} scene={scene} />;
    case "twohands":
      return <TwoHandsGame {...props} scene={scene} />;
    case "signfix":
      return <SignFixGame {...props} scene={scene} />;
    case "racejudge":
      return <RaceJudgeGame {...props} scene={scene} />;
    case "ducksigns":
      return <DuckSignsGame {...props} scene={scene} />;
    case "paintboats":
      return <PaintBoatsGame {...props} scene={scene} />;
    case "turtleraft":
      return <TurtleRaftGame {...props} scene={scene} />;
    case "splitstick":
      return <SplitStickGame {...props} scene={scene} />;
    case "crocmouth":
      return <CrocMouthGame {...props} scene={scene} />;
    case "beatfish":
      return <BeatFishGame {...props} scene={scene} />;
    case "crownfix":
      return <CrownFixGame {...props} scene={scene} />;
    case "trackfix":
      return <TrackFixGame {...props} scene={scene} />;
    case "cardgap":
      return <CardGapGame {...props} scene={scene} />;
    case "cardline":
      return <CardLineGame {...props} scene={scene} />;
    case "rocket":
      return <RocketGame {...props} scene={scene} />;
    case "marblebag":
      return <MarbleBagGame {...props} scene={scene} />;
    case "leafducks":
      return <LeafDucksGame {...props} scene={scene} />;
    case "frogback":
      return <FrogBackGame {...props} scene={scene} />;
    case "bridgehop":
      return <BridgeHopGame {...props} scene={scene} />;
    case "tagbaskets":
      return <TagBasketsGame {...props} scene={scene} />;
    case "evenup":
      return <EvenUpGame {...props} scene={scene} />;
    case "partycups":
      return <PartyCupsGame {...props} scene={scene} />;
    case "kitcheck":
      return <KitCheckGame {...props} scene={scene} />;
    case "bridge":
      return <BridgeGame {...props} scene={scene} />;
    case "wontfit":
      return <WontFitGame {...props} scene={scene} />;
    case "showhow":
      return <ShowHowGame {...props} scene={scene} />;
    case "saytray":
      return <SayTrayGame {...props} scene={scene} />;
    case "teentrain":
      return <TeenTrainGame {...props} scene={scene} />;
    case "dealout":
      return <DealOutGame {...props} scene={scene} />;
    case "partybags":
      return <PartyBagsGame {...props} scene={scene} />;
    case "fairstamp":
      return <FairStampGame {...props} scene={scene} />;
    case "onestone":
      return <OneStoneGame {...props} scene={scene} />;
    case "nextdoor":
      return <NextDoorGame {...props} scene={scene} />;
    case "bubbletrail":
      return <BubbleTrailGame {...props} scene={scene} />;
    case "pick":
      return <PickGame {...props} scene={scene} />;
    case "sort":
      return <SortGame {...props} scene={scene} />;
    case "order":
      return <OrderGame {...props} scene={scene} />;
    case "keypad":
      return <KeypadGame {...props} scene={scene} />;
    case "tray":
      return <TrayGame {...props} scene={scene} />;
    case "clock":
      return <ClockGame {...props} scene={scene} />;
    case "hop":
      return <HopGame {...props} scene={scene} />;
    case "duel":
      return <DuelGame {...props} scene={scene} />;
    case "beads":
      return <BeadsGame {...props} scene={scene} />;
    case "jobdocks":
      return <JobDocksGame {...props} scene={scene} />;
    case "wordwagons":
      return <WordWagonsGame {...props} scene={scene} />;
    case "gatesorter":
      return <GateSorterGame {...props} scene={scene} />;
    case "startline":
      return <StartLineGame {...props} scene={scene} />;
    case "lengthladder":
      return <LengthLadderGame {...props} scene={scene} />;
    case "seesaw":
      return <SeesawGame {...props} scene={scene} />;
    case "springpads":
      return <SpringPadsGame {...props} scene={scene} />;
    case "windy":
      return <WindyGame {...props} scene={scene} />;
    case "cupmatch":
      return <CupMatchGame {...props} scene={scene} />;
    case "toolpairs":
      return <ToolPairsGame {...props} scene={scene} />;
    case "fitmiddle":
      return <FitMiddleGame {...props} scene={scene} />;
    case "parcelparade":
      return <ParcelParadeGame {...props} scene={scene} />;
    case "sizetrain":
      return <SizeTrainGame {...props} scene={scene} />;
    case "zoomtool":
      return <ZoomToolGame {...props} scene={scene} />;
    case "tipjug":
      return <TipJugGame {...props} scene={scene} />;
    case "robotcount":
      return <RobotCountGame {...props} scene={scene} />;
    case "lasttag":
      return <LastTagGame {...props} scene={scene} />;
    case "dotsnap":
      return <DotSnapGame {...props} scene={scene} />;
    case "tidecrabs":
      return <TideCrabsGame {...props} scene={scene} />;
    case "signbridge":
      return <SignBridgeGame {...props} scene={scene} />;
    case "skygate":
      return <SkyGateGame {...props} scene={scene} />;
    case "nibbles":
      return <NibblesGame {...props} scene={scene} />;
    case "hands":
      return <HandsGame {...props} scene={scene} />;
    case "sketch":
      return <SketchGame {...props} scene={scene} />;
    case "shellflash":
      return <ShellFlashGame {...props} scene={scene} />;
    case "tenflash":
      return <TenFlashGame {...props} scene={scene} />;
    case "trickyrows":
      return <TrickyRowsGame {...props} scene={scene} />;
    case "zerogate":
      return <ZeroGateGame {...props} scene={scene} />;
    case "creektwins":
      return <CreekTwinsGame {...props} scene={scene} />;
    case "numberhunt":
      return <NumberHuntGame {...props} scene={scene} />;
    case "numbertag":
      return <NumberTagGame {...props} scene={scene} />;
    case "makefair":
      return <MakeFairGame {...props} scene={scene} />;
    case "picnic":
      return <PicnicGame {...props} scene={scene} />;
    case "feedbowl":
      return <FeedBowlGame {...props} scene={scene} />;
    case "leaveboat":
      return <LeaveBoatGame {...props} scene={scene} />;
    case "morechute":
      return <MoreChuteGame {...props} scene={scene} />;
    case "pairup":
      return <PairUpGame {...props} scene={scene} />;
    case "emptybasket":
      return <EmptyBasketGame {...props} scene={scene} />;
    case "stillsame":
      return <StillSameGame {...props} scene={scene} />;
    case "cottagesort":
      return <CottageSortGame {...props} scene={scene} />;
    case "fireflyflash":
      return <FireflyFlashGame {...props} scene={scene} />;
    case "touchonce":
      return <TouchOnceGame {...props} scene={scene} />;
    case "fruitbasket":
      return <FruitBasketGame {...props} scene={scene} />;
    case "growtiles":
      return <GrowTilesGame {...props} scene={scene} />;
    case "carrollcabin":
      return <CarrollCabinGame {...props} scene={scene} />;
    case "hooplasso":
      return <HoopLassoGame {...props} scene={scene} />;
    case "mysteryhoops":
      return <MysteryHoopsGame {...props} scene={scene} />;
    case "ownrule":
      return <OwnRuleGame {...props} scene={scene} />;
    case "tileorder":
      return <TileOrderGame {...props} scene={scene} />;
    case "echo":
      return <EchoGame {...props} scene={scene} />;
    case "cluelineup":
      return <ClueLineupGame {...props} scene={scene} />;
    case "cubecount":
      return <CubeCountGame {...props} scene={scene} />;
    case "cubepath":
      return <CubePathGame {...props} scene={scene} />;
    case "mindgap":
      return <MindGapGame {...props} scene={scene} />;
    case "clipguess":
      return <ClipGuessGame {...props} scene={scene} />;
    case "balancesay":
      return <BalanceSayGame {...props} scene={scene} />;
    case "pourshow":
      return <PourShowGame {...props} scene={scene} />;
    case "bottlestory":
      return <BottleStoryGame {...props} scene={scene} />;
    case "fibfact":
      return <FibFactGame {...props} scene={scene} />;
    case "cubebalance":
      return <CubeBalanceGame {...props} scene={scene} />;
    case "mysteryparcel":
      return <MysteryParcelGame {...props} scene={scene} />;
    case "weighoff":
      return <WeighOffGame {...props} scene={scene} />;
    case "bigunit":
      return <BigUnitGame {...props} scene={scene} />;
    case "helperstick":
      return <HelperStickGame {...props} scene={scene} />;
    case "willitfit":
      return <WillItFitGame {...props} scene={scene} />;
    case "spellshape":
      return <SpellShapeGame {...props} scene={scene} />;
    case "shapecart":
      return <ShapeCartGame {...props} scene={scene} />;
    case "trirepair":
      return <TriRepairGame {...props} scene={scene} />;
    case "splitter":
      return <SplitterGame {...props} scene={scene} />;
    case "solidbag":
      return <SolidBagGame {...props} scene={scene} />;
    case "labelfix":
      return <LabelFixGame {...props} scene={scene} />;
    case "roadsort":
      return <RoadSortGame {...props} scene={scene} />;
    case "pathbuild":
      return <PathBuildGame {...props} scene={scene} />;
    case "rulerbridge":
      return <RulerBridgeGame {...props} scene={scene} />;
    case "stringtight":
      return <StringTightGame {...props} scene={scene} />;
    case "pencopy":
      return <PenCopyGame {...props} scene={scene} />;
    case "solidrain":
      return <SolidRainGame {...props} scene={scene} />;
    case "turnfit":
      return <TurnFitGame {...props} scene={scene} />;
    case "tidehoops":
      return <TideHoopsGame {...props} scene={scene} />;
    case "rowseven":
      return <RowsEvenGame {...props} scene={scene} />;
    case "fibfinder":
      return <FibFinderGame {...props} scene={scene} />;
    case "prints":
      return <PrintsGame {...props} scene={scene} />;
    case "stepdial":
      return <StepDialGame {...props} scene={scene} />;
    case "depottrain":
      return <DepotTrainGame {...props} scene={scene} />;
    case "tunnelwagon":
      return <TunnelWagonGame {...props} scene={scene} />;
    case "frogpond":
      return <FrogPondGame {...props} scene={scene} />;
    case "batcave":
      return <BatCaveGame {...props} scene={scene} />;
    case "keychest":
      return <KeyChestGame {...props} scene={scene} />;
    case "fib":
      return <FibGame {...props} scene={scene} />;
    case "bridges":
      return <BridgesGame {...props} scene={scene} />;
    case "harbourscale":
      return <HarbourScaleGame {...props} scene={scene} />;
    case "tipcall":
      return <TipCallGame {...props} scene={scene} />;
    case "shutter":
      return <ShutterGame {...props} scene={scene} />;
    case "mixup":
      return <MixupGame {...props} scene={scene} />;
    case "caravan":
      return <CaravanGame {...props} scene={scene} />;
    case "spotlight":
      return <SpotlightGame {...props} scene={scene} />;
    case "timewords":
      return <TimeWordsGame {...props} scene={scene} />;
    case "sunmoon":
      return <SunMoonGame {...props} scene={scene} />;
    case "calcorner":
      return <CalCornerGame {...props} scene={scene} />;
    case "daydoors":
      return <DayDoorsGame {...props} scene={scene} />;
    case "howlong":
      return <HowLongGame {...props} scene={scene} />;
    case "dunerace":
      return <DuneRaceGame {...props} scene={scene} />;
    case "daystones":
      return <DayStonesGame {...props} scene={scene} />;
    case "weeksong":
      return <WeekSongGame {...props} scene={scene} />;
    case "tornpage":
      return <TornPageGame {...props} scene={scene} />;
    case "skydial":
      return <SkyDialGame {...props} scene={scene} />;
    case "tellflash":
      return <TellFlashGame {...props} scene={scene} />;
    case "towerframe":
      return <TowerFrameGame {...props} scene={scene} />;
    case "sealswim":
      return <SealSwimGame {...props} scene={scene} />;
    case "roborun":
      return <RoboRunGame {...props} scene={scene} />;
    case "mapgap":
      return <MapGapGame {...props} scene={scene} />;
    case "notedrive":
      return <NoteDriveGame {...props} scene={scene} />;
    case "teddystones":
      return <TeddyStonesGame {...props} scene={scene} />;
    case "dancemaker":
      return <DanceMakerGame {...props} scene={scene} />;
    case "copyshelf":
      return <CopyShelfGame {...props} scene={scene} />;
    case "towercopy":
      return <TowerCopyGame {...props} scene={scene} />;
    case "stage":
      return <StageGame {...props} scene={scene} />;
    case "balldrop":
      return <BallDropGame {...props} scene={scene} />;
    case "toyroom":
      return <ToyRoomGame {...props} scene={scene} />;
    case "wordbaskets":
      return <WordBasketsGame {...props} scene={scene} />;
    case "barrel":
      return <BarrelGame {...props} scene={scene} />;
    case "ashore":
      return <AshoreGame {...props} scene={scene} />;
    case "coconutraft":
      return <CoconutRaftGame {...props} scene={scene} />;
    case "teenwrite":
      return <TeenWriteGame {...props} scene={scene} />;
    case "hopchant":
      return <HopChantGame {...props} scene={scene} />;
    case "dancepairs":
      return <DancePairsGame {...props} scene={scene} />;
    case "lonelysock":
      return <LonelySockGame {...props} scene={scene} />;
    case "fixpairs":
      return <FixPairsGame {...props} scene={scene} />;
    case "gemdoors":
      return <GemDoorsGame {...props} scene={scene} />;
    case "tensstairs":
      return <TensStairsGame {...props} scene={scene} />;
    case "numtrace":
      return <NumTraceGame {...props} scene={scene} />;
    case "coinfree":
      return <CoinFreeGame {...props} scene={scene} />;
    case "shopkeeper":
      return <ShopkeeperGame {...props} scene={scene} />;
    case "namemoney":
      return <NameMoneyGame {...props} scene={scene} />;
    case "coinswap":
      return <CoinSwapGame {...props} scene={scene} />;
    case "coinrace":
      return <CoinRaceGame {...props} scene={scene} />;
    case "coinshelf":
      return <CoinShelfGame {...props} scene={scene} />;
    case "coinbelt":
      return <CoinBeltGame {...props} scene={scene} />;
    case "coinpairs":
      return <CoinPairsGame {...props} scene={scene} />;
    case "coinshop":
      return <CoinShopGame {...props} scene={scene} />;
    case "couple":
      return <CoupleGame {...props} scene={scene} />;
    case "lights":
      return <LightsGame {...props} scene={scene} />;
    case "dub":
      return <DubGame {...props} scene={scene} />;
    case "critters":
      return <CrittersGame {...props} scene={scene} />;
    case "toybins":
      return <ToyBinsGame {...props} scene={scene} />;
    case "laundry":
      return <LaundryGame {...props} scene={scene} />;
    case "gate":
      return <GateGame {...props} scene={scene} />;
    case "shoepairs":
      return <ShoePairsGame {...props} scene={scene} />;
    case "graphgarden":
      return <GraphGardenGame {...props} scene={scene} />;
    case "jarguess":
      return <JarGuessGame {...props} scene={scene} />;
    case "scoop":
      return <ScoopGame {...props} scene={scene} />;
    case "fairtrucks":
      return <FairTrucksGame {...props} scene={scene} />;
    case "zoomflash":
      return <ZoomFlashGame {...props} scene={scene} />;
    case "pitpairs":
      return <PitPairsGame {...props} scene={scene} />;
    case "dicejump":
      return <DiceJumpGame {...props} scene={scene} />;
    case "tenrally":
      return <TenRallyGame {...props} scene={scene} />;
    case "tankframes":
      return <TankFramesGame {...props} scene={scene} />;
    case "mirrordomino":
      return <MirrorDominoGame {...props} scene={scene} />;
    case "undodoubler":
      return <UndoDoublerGame {...props} scene={scene} />;
    case "neardetective":
      return <NearDetectiveGame {...props} scene={scene} />;
    case "towerclimb":
      return <TowerClimbGame {...props} scene={scene} />;
    case "factgarage":
      return <FactGarageGame {...props} scene={scene} />;
    case "gridcruise":
      return <GridCruiseGame {...props} scene={scene} />;
    case "liftmove":
      return <LiftMoveGame {...props} scene={scene} />;
    case "leaps":
      return <LeapsGame {...props} scene={scene} />;
    case "hopsplit":
      return <HopSplitGame {...props} scene={scene} />;
    case "backhop":
      return <BackHopGame {...props} scene={scene} />;
    case "cratecrack":
      return <CrateCrackGame {...props} scene={scene} />;
    case "tenstwin":
      return <TensTwinGame {...props} scene={scene} />;
    case "doublebays":
      return <DoubleBaysGame {...props} scene={scene} />;
    case "sorterbox":
      return <SorterBoxGame {...props} scene={scene} />;
    case "marchgate":
      return <MarchGateGame {...props} scene={scene} />;
    case "shaperopes":
      return <ShapeRopesGame {...props} scene={scene} />;
    case "shapestones":
      return <ShapeStonesGame {...props} scene={scene} />;
    case "hoops":
      return <HoopsGame {...props} scene={scene} />;
    case "ladybird":
      return <LadybirdGame {...props} scene={scene} />;
    case "solidflip":
      return <SolidFlipGame {...props} scene={scene} />;
    case "solidpond":
      return <SolidPondGame {...props} scene={scene} />;
    case "flatpost":
      return <FlatPostGame {...props} scene={scene} />;
    case "streethunt":
      return <StreetHuntGame {...props} scene={scene} />;
    case "traceshape":
      return <TraceShapeGame {...props} scene={scene} />;
    case "slideramp":
      return <SlideRampGame {...props} scene={scene} />;
    case "tilttray":
      return <TiltTrayGame {...props} scene={scene} />;
    case "towerup":
      return <TowerUpGame {...props} scene={scene} />;
    case "seaglass":
      return <SeaGlassGame {...props} scene={scene} />;
    case "slidejoin":
      return <SlideJoinGame {...props} scene={scene} />;
    case "jigfill":
      return <JigFillGame {...props} scene={scene} />;
    case "nametags":
      return <NameTagsGame {...props} scene={scene} />;
    case "balloons":
      return <BalloonsGame {...props} scene={scene} />;
    case "pensticks":
      return <PenSticksGame {...props} scene={scene} />;
    case "walksides":
      return <WalkSidesGame {...props} scene={scene} />;
    case "oddshadow":
      return <OddShadowGame {...props} scene={scene} />;
    case "shapeposter":
      return <ShapePosterGame {...props} scene={scene} />;
    case "shapebingo":
      return <ShapeBingoGame {...props} scene={scene} />;
    case "gobbler":
      return <GobblerGame {...props} scene={scene} />;
    case "foldflag":
      return <FoldFlagGame {...props} scene={scene} />;
    case "twinrockets":
      return <TwinRocketsGame {...props} scene={scene} />;
    case "doublelanes":
      return <DoubleLanesGame {...props} scene={scene} />;
    case "tidycart":
      return <TidyCartGame {...props} scene={scene} />;
    case "pens":
      return <PensGame {...props} scene={scene} />;
    case "signs":
      return <SignsGame {...props} scene={scene} />;
    case "lantern":
      return <LanternGame {...props} scene={scene} />;
    case "stamp":
      return <StampGame {...props} scene={scene} />;
    case "gift":
      return <GiftGame {...props} scene={scene} />;
    case "parade":
      return <ParadeGame {...props} scene={scene} />;
    case "blockparade":
      return <BlockParadeGame {...props} scene={scene} />;
    case "orderfill":
      return <OrderFillGame {...props} scene={scene} />;
    case "mend":
      return <MendGame {...props} scene={scene} />;
    case "splice":
      return <SpliceGame {...props} scene={scene} />;
    case "rewind":
      return <RewindGame {...props} scene={scene} />;
    case "catch":
      return <CatchGame {...props} scene={scene} />;
  }
}
