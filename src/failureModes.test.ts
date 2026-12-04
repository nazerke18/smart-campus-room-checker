import { describe, expect, it } from "vitest";
import { checkAvailability, type BookingContext } from "@/lib/booking";
import { CURRENT_FICTIONAL_MIN, EXISTING_BOOKINGS } from "@/lib/bookingFixtures";
import {
  explainAvailability,
  reasonCodeFromVerdict,
  type ExplanationOutput,
} from "@/lib/explainAvailability";

const ROOM = "Thompson Engineering Hall — Room 204B";

function ctx(overrides: Partial<BookingContext> = {}): BookingContext {
  return {
    now: CURRENT_FICTIONAL_MIN,
    blocked: false,
    bookings: EXISTING_BOOKINGS,
    ...overrides,
  };
}

const FALLBACK =
  "Availability information is currently unavailable for this room. Please try again.";

// TC08/TC09 harness: simulates the adapter as a remote service that can hang
// or fail, wrapped in a local timeout. Never used in production code.
function simulateRemoteAdapter(
  input: unknown,
  mode: "hang" | "fail"
): Promise<ExplanationOutput> {
  const remote =
    mode === "fail"
      ? Promise.reject(new Error("simulated service failure")).catch(() => ({
          explanation: FALLBACK,
        }))
      : new Promise<ExplanationOutput>(() => {}); // never resolves
  const timeout = new Promise<ExplanationOutput>((resolve) =>
    setTimeout(() => resolve({ explanation: FALLBACK }), 25)
  );
  return Promise.race([remote, timeout]);
}

describe("TC01 — Available room", () => {
  it("marks 09:15–10:00 (touching the 10:00 booking) available", () => {
    const verdict = checkAvailability({ startMin: 555, endMin: 600 }, ctx());
    expect(verdict.status).toBe("available");
    expect(reasonCodeFromVerdict(verdict)).toBe("AVAILABLE");
  });
});

describe("TC02 — Overlapping booking", () => {
  it("rejects 10:00–11:00 as an overlap", () => {
    const verdict = checkAvailability({ startMin: 600, endMin: 660 }, ctx());
    expect(verdict.status).toBe("unavailable");
    expect(verdict.reason).toMatch(/overlaps the existing booking/i);
    expect(reasonCodeFromVerdict(verdict)).toBe("OVERLAP");
  });
});

describe("TC03 — Blocked room", () => {
  it("rejects any slot while blocked", () => {
    const verdict = checkAvailability(
      { startMin: 555, endMin: 600 },
      ctx({ blocked: true })
    );
    expect(verdict.status).toBe("unavailable");
    expect(verdict.reason).toMatch(/blocked/i);
    expect(reasonCodeFromVerdict(verdict)).toBe("ROOM_BLOCKED");
  });
});

describe("TC04 — Invalid time range", () => {
  it("rejects end before start (11:00–10:00)", () => {
    const verdict = checkAvailability({ startMin: 660, endMin: 600 }, ctx());
    expect(verdict.status).toBe("unavailable");
    expect(verdict.reason).toMatch(/later than the start/i);
    expect(reasonCodeFromVerdict(verdict)).toBe("INVALID_TIME");
  });
});

describe("TC05 — Past time", () => {
  it("rejects 08:00–09:00, which starts before the fictional now (09:00)", () => {
    const verdict = checkAvailability({ startMin: 480, endMin: 540 }, ctx());
    expect(verdict.status).toBe("unavailable");
    expect(verdict.reason).toMatch(/after the current fictional time/i);
    expect(reasonCodeFromVerdict(verdict)).toBe("INVALID_TIME");
  });
});

describe("TC06 — Empty input", () => {
  it("rejects missing start and end times", () => {
    const verdict = checkAvailability({ startMin: null, endMin: null }, ctx());
    expect(verdict.status).toBe("unavailable");
    expect(verdict.reason).toMatch(/valid start time/i);
  });

  it("rejects the adapter input when fields are missing", () => {
    const out = explainAvailability({});
    expect(out.explanation).toBe(FALLBACK);
  });
});

describe("TC07 — Excessively long input", () => {
  it("rejects a 225-minute slot (09:15–13:00)", () => {
    const verdict = checkAvailability({ startMin: 555, endMin: 780 }, ctx());

    expect(verdict.status).toBe("unavailable");
    expect(verdict.reason).toMatch(/maximum allowed duration is 120 minutes/i);
    expect(reasonCodeFromVerdict(verdict)).toBe("TOO_LONG");
  });
});
  
describe("TC08 — Simulated adapter timeout", () => {
  it("falls back and never changes the checker verdict", async () => {
    const verdictBefore = checkAvailability({ startMin: 600, endMin: 660 }, ctx());
    const out = await simulateRemoteAdapter(
      {
        roomLabel: ROOM,
        startTime: "10:00",
        endTime: "11:00",
        isAvailable: verdictBefore.status === "available",
        reasonCode: reasonCodeFromVerdict(verdictBefore),
      },
      "hang"
    );
    expect(out.explanation).toBe(FALLBACK);
    const verdictAfter = checkAvailability({ startMin: 600, endMin: 660 }, ctx());
    expect(verdictAfter).toEqual(verdictBefore);
  });
});

describe("TC09 — Simulated adapter failure", () => {
  it("falls back and never changes the checker verdict", async () => {
    const verdictBefore = checkAvailability({ startMin: 555, endMin: 600 }, ctx());
    const out = await simulateRemoteAdapter(
      {
        roomLabel: ROOM,
        startTime: "09:15",
        endTime: "10:00",
        isAvailable: verdictBefore.status === "available",
        reasonCode: reasonCodeFromVerdict(verdictBefore),
      },
      "fail"
    );
    expect(out.explanation).toBe(FALLBACK);
    const verdictAfter = checkAvailability({ startMin: 555, endMin: 600 }, ctx());
    expect(verdictAfter).toEqual(verdictBefore);
  });
});

describe("Data integrity — booking data unchanged across all scenarios", () => {
  it("leaves EXISTING_BOOKINGS exactly as defined", () => {
    expect(EXISTING_BOOKINGS).toEqual([
      { start: 600, end: 660, title: "Existing Booking (10:00 AM – 11:00 AM)" },
    ]);
  });
});
