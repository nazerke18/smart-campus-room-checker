import { describe, expect, it } from "vitest";
import { isVerdictStale } from "@/lib/verdictStale";

const inputs = {
  startTime: "10:00",
  endTime: "11:00",
  untilMidnight: false,
  blocked: false,
};

describe("F02 — verdict staleness detection", () => {
  it("is stale when no check has been run", () => {
    expect(isVerdictStale(null, inputs)).toBe(true);
  });

  it("is fresh when inputs match the checked snapshot", () => {
    expect(isVerdictStale(inputs, inputs)).toBe(false);
  });

  it("is stale after editing a time field", () => {
    expect(isVerdictStale(inputs, { ...inputs, startTime: "12:00" })).toBe(true);
    expect(isVerdictStale(inputs, { ...inputs, endTime: "13:00" })).toBe(true);
  });

  it("is stale after toggling blocked or until-midnight", () => {
    expect(isVerdictStale(inputs, { ...inputs, blocked: true })).toBe(true);
    expect(isVerdictStale(inputs, { ...inputs, untilMidnight: true })).toBe(true);
  });
});
