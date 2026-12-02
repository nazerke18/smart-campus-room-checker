
import { describe, it, expect } from "vitest";
import {
  checkAvailability,
  findBookingConflict,
  overlaps,
  type BookingContext,
} from "@/lib/booking";
import { EXISTING_BOOKINGS } from "@/lib/bookingFixtures";

const baseContext: BookingContext = {
  now: 540,
  blocked: false,
  bookings: EXISTING_BOOKINGS,
};

describe("BUG-A: Booking overlap tests", () => {
  it("allows touching endpoints", () => {
    const result = overlaps(
      { start: 660, end: 720 },
      { start: 600, end: 660 }
    );
    expect(result).toBe(false);
  });

  it("rejects real overlaps", () => {
    const result = overlaps(
      { start: 630, end: 690 },
      { start: 600, end: 660 }
    );
    expect(result).toBe(true);
  });

  it("allows separate bookings", () => {
    const result = overlaps(
      { start: 720, end: 780 },
      { start: 600, end: 660 }
    );
    expect(result).toBe(false);
  });
});

describe("BUG-B: Booking data must not change", () => {
  it("does not modify bookings for touching endpoints", () => {
    const before = structuredClone(EXISTING_BOOKINGS);
    const candidate = { start: 660, end: 720 };
    const clash = findBookingConflict(candidate, EXISTING_BOOKINGS);

    expect(clash).toBeUndefined();
    expect(EXISTING_BOOKINGS).toEqual(before);
  });

  it("does not modify bookings for overlapping endpoints", () => {
    const before = structuredClone(EXISTING_BOOKINGS);
    const candidate = { start: 630, end: 690 };
    const clash = findBookingConflict(candidate, EXISTING_BOOKINGS);

    expect(clash).toEqual(EXISTING_BOOKINGS[0]);
    expect(EXISTING_BOOKINGS).toEqual(before);
  });
});

describe("checkAvailability", () => {
  it("accepts a start strictly after the current time", () => {
    const verdict = checkAvailability({ startMin: 541, endMin: 600 }, baseContext);
    expect(verdict.status).toBe("available");
  });

  it("rejects a start equal to the current time (AC1)", () => {
    const verdict = checkAvailability({ startMin: 540, endMin: 600 }, baseContext);
    expect(verdict.status).toBe("unavailable");
    expect(verdict.slot).toBeUndefined();
  });

  it("rejects an end before or equal to the start (AC1)", () => {
    expect(checkAvailability({ startMin: 700, endMin: 700 }, baseContext).status).toBe("unavailable");
    expect(checkAvailability({ startMin: 800, endMin: 700 }, baseContext).status).toBe("unavailable");
  });

  it("rejects missing times (AC1)", () => {
    expect(checkAvailability({ startMin: null, endMin: 700 }, baseContext).status).toBe("unavailable");
    expect(checkAvailability({ startMin: 700, endMin: null }, baseContext).status).toBe("unavailable");
  });

  it("accepts a slot ending exactly at 24:00 (AC1)", () => {
    const verdict = checkAvailability({ startMin: 1380, endMin: 1440 }, baseContext);
    expect(verdict.status).toBe("available");
  });

  it("accepts exactly 120 minutes and rejects 121 (AC2)", () => {
    expect(checkAvailability({ startMin: 720, endMin: 840 }, baseContext).status).toBe("available");
    expect(checkAvailability({ startMin: 720, endMin: 841 }, baseContext).status).toBe("unavailable");
  });

  it("rejects 121 minutes with the new validation message (Issue #2)", () => {
    const verdict = checkAvailability(
      { startMin: 720, endMin: 841 },
      baseContext
    );

    expect(verdict.status).toBe("unavailable");
    expect(verdict.reason).toBe(
      "Invalid booking duration: 121 minutes requested. The maximum allowed duration is 120 minutes."
    );
  });

  it("makes every request unavailable when the room is blocked (AC3)", () => {
    const verdict = checkAvailability(
      { startMin: 720, endMin: 780 },
      { ...baseContext, blocked: true }
    );

    expect(verdict.status).toBe("unavailable");
    expect(verdict.slot).toEqual({ start: 720, end: 780 });
  });

  it("treats touching endpoints as available and overlaps as unavailable (AC4)", () => {
    expect(checkAvailability({ startMin: 660, endMin: 720 }, baseContext).status).toBe("available");
    expect(checkAvailability({ startMin: 630, endMin: 690 }, baseContext).status).toBe("unavailable");
  });

  it("does not modify the bookings it reads", () => {
    const before = structuredClone(EXISTING_BOOKINGS);
    checkAvailability({ startMin: 630, endMin: 690 }, baseContext);
    expect(EXISTING_BOOKINGS).toEqual(before);
  });
});
