export * from "./types.ts";
export * from "./data.ts";
export { allocate, cancelEmployee, checkPair, feasibleModes, groupWarning, isPriority, safetyNotes, withCancellation } from "./engine.ts";
export type { AllocateOptions, FailReason, PairCheck } from "./engine.ts";
export { runChecks } from "./checks.ts";
export type { CheckOptions } from "./checks.ts";
export { parseOfferSessions, parseSessionCount, parseWindows } from "./parse.ts";
