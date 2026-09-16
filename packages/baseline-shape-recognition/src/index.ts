export type {
  Grade,
  QuestionOption,
  ShapeName,
  ShapeRecognitionQuestion,
  ShapeRecognitionSession,
} from "./types.js";
export { COMPETENCY_ID } from "./types.js";
export { generateShapeRecognitionQuestion } from "./generate.js";
export { baselineShapeRecognitionPlugin, createSession, createMasterySignal } from "./plugin.js";
