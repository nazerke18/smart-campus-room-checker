import { describe, expect, it } from "vitest";
import { checkAvailability } from "@/lib/booking";
import { CURRENT_FICTIONAL_MIN, EXISTING_BOOKINGS } from "@/lib/bookingFixtures";
import {
  explainAvailability,
  reasonCodeFromVerdict,
  type ExplanationInput,
} from "@/lib/explainAvailability";

const ROOM = "Thompson Engineering Hall — Room 204B";

function input(partial: Partial<ExplanationInput>): ExplanationInput {
  return {
    roomLabel: ROOM,
    startTime: "10:00",
    endTime: "11:00",
    isAvailable: false,
    reasonCode: "OVERLAP",
    ...partial,
  };
}

describe("reasonCodeFromVerdict", () => {
  it("maps a passed check to AVAILABLE", () => {
    const verdict = checkAvailability(
      { startMin: 660, endMin: 720 },
      { now: CURRENT_FICTIONAL_MIN, blocked: false, bookings: EXISTING_BOOKINGS }
    );
    expect(reasonCodeFromVerdict(verdict)).toBe("AVAILABLE");
  });

  it("maps an overlap verdict to OVERLAP", () => {
    const verdict = checkAvailability(
      { startMin: 630, endMin: 690 },
      { now: CURRENT_FICTIONAL_MIN, blocked: false, bookings: EXISTING_BOOKINGS }
    );
    expect(reasonCodeFromVerdict(verdict)).toBe("OVERLAP");
  });

  it("maps a blocked room to ROOM_BLOCKED", () => {
    const verdict = checkAvailability(
      { startMin: 660, endMin: 720 },
      { now: CURRENT_FICTIONAL_MIN, blocked: true, bookings: EXISTING_BOOKINGS }
    );
    expect(reasonCodeFromVerdict(verdict)).toBe("ROOM_BLOCKED");
  });
});

describe("explainAvailability", () => {
  it("explains an available slot", () => {
    const out = explainAvailability(
      input({ isAvailable: true, reasonCode: "AVAILABLE" })
    );
    expect(out.explanation).toContain(ROOM);
    expect(out.explanation).toContain("10:00");
  });

  it("explains each failure reason code", () => {
    for (const code of ["TOO_LONG", "ROOM_BLOCKED", "OVERLAP", "INVALID_TIME"] as const) {
      const out = explainAvailability(input({ reasonCode: code }));
      expect(out.explanation.length).toBeGreaterThan(0);
      expect(out.explanation).not.toContain("undefined");
    }
  });

  it("returns the fallback for invalid input instead of throwing", () => {
    expect(explainAvailability(null).explanation).toMatch(/unavailable for this room/i);
    expect(explainAvailability({}).explanation).toMatch(/unavailable for this room/i);
    expect(
      explainAvailability(input({ reasonCode: "UNKNOWN" as never })).explanation
    ).toMatch(/unavailable for this room/i);
    expect(
      explainAvailability(input({ startTime: "25:99" })).explanation
    ).toMatch(/unavailable for this room/i);
  });

  it("F01 — rejects inherited Object keys as reasonCode", () => {
    for (const inherited of ["toString", "hasOwnProperty", "constructor", "__proto__"]) {
      const out = explainAvailability(input({ reasonCode: inherited as never }));
      expect(out.explanation).toMatch(/unavailable for this room/i);
      expect(out.explanation).not.toBe("[object Object]");
    }
  });

  it("never returns undefined for any input", () => {
    const garbage = [0, "x", [], { reasonCode: null }, () => {}];
    for (const g of garbage) {
      expect(typeof explainAvailability(g).explanation).toBe("string");
    }
  });
});
