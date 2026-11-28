import { describe, expect, it } from "vitest";
import { comparedWithStarlink, formatCompact, formatCount, formatLongDate, formatTimes, linearShare, logShare } from "./format";

describe("count formatters", () => {
  it("groups and compacts the density presets", () => {
    expect(formatCount(1_000_000)).toBe("1,000,000");
    expect(formatCount(11200)).toBe("11,200");
    expect(formatCompact(1)).toBe("1");
    expect(formatCompact(10_000)).toBe("10k");
    expect(formatCompact(100_000)).toBe("100k");
    expect(formatCompact(500_000)).toBe("500k");
    expect(formatCompact(1_000_000)).toBe("1M");
    expect(formatCompact(11_200)).toBe("11,200");
  });

  it("writes the grant dates in the order’s style", () => {
    expect(formatLongDate("2033-11-25")).toBe("25 November 2033");
    expect(formatLongDate("2033-11-25", "zh-Hans")).toBe("2033年11月25日");
  });

  it("compares a count with the reported Starlink snapshot", () => {
    expect(formatTimes(1_000_000, 11_200)).toBe("89×");
    expect(formatTimes(100_000, 11_200)).toBe("8.9×");
    expect(comparedWithStarlink(1_000_000)).toBe("about 89× the reported Starlink snapshot");
    expect(comparedWithStarlink(1)).toBe("about 1/11,200 of the reported Starlink snapshot");
    expect(comparedWithStarlink(1_000_000, 11_200, "zh-Hans")).toBe("约为所报道 Starlink 快照的 89 倍");
    expect(linearShare(11_200, 1_000_000)).toBeCloseTo(0.0112, 5);
    expect(logShare(11_200, 1_000_000)).toBeCloseTo(Math.log10(11_200) / 6, 5);
    expect(logShare(1_000_000, 1_000_000)).toBe(1);
  });
});
