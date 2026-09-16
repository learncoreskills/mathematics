export type {
  Attribute,
  DirectComparisonQuestion,
  DirectComparisonSession,
  Grade,
  QuestionOption,
} from "./types.js";
export { COMPETENCY_ID } from "./types.js";
export { generateDirectComparisonQuestion } from "./generate.js";
export { baselineDirectComparisonPlugin, createSession, createMasterySignal } from "./plugin.js";
