import type { AvailabilityVerdict } from "@/lib/booking";
import { formatClock } from "@/lib/booking";

/**
 * Structured input contract for the Explain Availability adapter.
 * Derived from the deterministic checker's verdict — the checker is the
 * only source of truth and the adapter never re-derives availability.
 */
export type ExplanationInput = {
  roomLabel: string;
  startTime: string;
  endTime: string;
  isAvailable: boolean;
  reasonCode: ReasonCode;
};

export type ReasonCode =
  | "INVALID_TIME"
  | "TOO_LONG"
  | "ROOM_BLOCKED"
  | "OVERLAP"
  | "AVAILABLE";

export type ExplanationOutput = { explanation: string };

const FALLBACK =
  "Availability information is currently unavailable for this room. Please try again.";

const EXPLANATIONS: Record<ReasonCode, (i: ExplanationInput) => string> = {
  INVALID_TIME: () =>
    "The requested times are not valid, so the slot cannot be checked. Times must be within 00:00–24:00 with the end after the start, and after the current time.",
  TOO_LONG: (i) =>
    `${i.roomLabel} cannot be booked from ${i.startTime} to ${i.endTime}: bookings are limited to 120 minutes.`,
  ROOM_BLOCKED: (i) =>
    `${i.roomLabel} is currently blocked for maintenance, so ${i.startTime}–${i.endTime} cannot be booked.`,
  OVERLAP: (i) =>
    `${i.roomLabel} is already booked during part of ${i.startTime}–${i.endTime}. Choose a slightly different time — the room is free right before or after the clash.`,
  AVAILABLE: (i) =>
    `Good news: ${i.roomLabel} is free from ${i.startTime} to ${i.endTime} (${formatClockSafe(i)}). You can plan your session in this slot.`,
};

function formatClockSafe(i: ExplanationInput): string {
  return i.endTime === "24:00" ? "midnight" : formatClockStr(i.endTime);
}

function formatClockStr(hhmm: string): string {
  const min = /^(\d{2}):(\d{2})$/.exec(hhmm.trim());
  if (!min) return hhmm;
  return formatClock(Number(min[1]) * 60 + Number(min[2]));
}

function validateInput(i: unknown): i is ExplanationInput {
  if (typeof i !== "object" || i === null) return false;
  const v = i as Record<string, unknown>;
  return (
    typeof v.roomLabel === "string" &&
    v.roomLabel.trim().length > 0 &&
    typeof v.startTime === "string" &&
    /^([01]\d|2[0-3]):[0-5]\d$/.test(v.startTime) &&
    typeof v.endTime === "string" &&
    /^(([01]\d|2[0-3]):[0-5]\d|24:00)$/.test(v.endTime) &&
    typeof v.isAvailable === "boolean" &&
    typeof v.reasonCode === "string" &&
    Object.prototype.hasOwnProperty.call(EXPLANATIONS, v.reasonCode)
  );
}

/**
 * Mock LLM adapter. Deterministic, local, no network.
 * Never throws: every failure path returns the fallback explanation.
 */
export function explainAvailability(i: unknown): ExplanationOutput {
  if (!validateInput(i)) return { explanation: FALLBACK };
  return { explanation: EXPLANATIONS[i.reasonCode](i) };
}

/**
 * Maps the checker's verdict to the adapter's reasonCode. Kept separate so the
 * verdict shape can evolve without touching the adapter contract.
 */
export function reasonCodeFromVerdict(v: AvailabilityVerdict): ReasonCode {
  if (v.status === "available") return "AVAILABLE";
  if (/maximum (?:allowed duration )?is 120\b/i.test(v.reason)) return "TOO_LONG";
  if (/blocked/i.test(v.reason)) return "ROOM_BLOCKED";
  if (/overlaps/i.test(v.reason)) return "OVERLAP";
  return "INVALID_TIME";
}
