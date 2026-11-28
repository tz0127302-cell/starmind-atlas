import { describe, expect, it } from "vitest";
import { AUTHORIZED_TOTAL, MILESTONES, daysBetween, nextMilestone, percentCount, trackFraction } from "./milestones";

describe("license milestones", () => {
  it("uses the four dates and the counts implied by the order", () => {
    expect(MILESTONES.map((milestone) => milestone.date)).toEqual([
      "2033-11-25",
      "2035-11-25",
      "2038-11-25",
      "2040-11-25",
    ]);
    expect(MILESTONES.map((milestone) => milestone.count)).toEqual([1, 100_000, 500_000, AUTHORIZED_TOTAL]);
    expect(percentCount(10)).toBe(100_000);
    expect(percentCount(50)).toBe(500_000);
    expect(percentCount(100)).toBe(1_000_000);
  });

  it("counts the long gaps in UTC days, including leap days", () => {
    expect(daysBetween("2026-11-25", "2033-11-25")).toBe(2557);
    expect(daysBetween("2026-11-25", "2035-11-25")).toBe(3287);
    expect(daysBetween("2026-11-25", "2038-11-25")).toBe(4383);
    expect(daysBetween("2026-11-25", "2040-11-25")).toBe(5114);
  });

  it("puts the first deadline halfway from the grant to completion", () => {
    expect(trackFraction("2026-11-25")).toBe(0);
    expect(trackFraction("2040-11-25")).toBe(1);
    expect(trackFraction("2033-11-25")).toBeCloseTo(0.5, 8);
  });

  it("finds the next deadline from a fixed today", () => {
    expect(nextMilestone("2026-11-28")?.id).toBe("first");
    expect(nextMilestone("2036-01-01")?.id).toBe("half");
    expect(nextMilestone("2041-01-01")).toBeNull();
  });
});
