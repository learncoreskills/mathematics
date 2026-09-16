export type { PrimesFactorsQuestion, PrimesFactorsSession, Grade, QuestionOption } from "./types.js";
export { COMPETENCY_ID } from "./types.js";
export { generatePrimesFactorsQuestion, isPrime } from "./generate.js";
export { numberSensePrimesFactorsPlugin, createSession, createMasterySignal } from "./plugin.js";
