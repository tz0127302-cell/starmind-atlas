import { describe, expect, it } from "vitest";
import { DEBATE, SOURCES } from "./sources";

describe("source list", () => {
  it("names the order and the three newsrooms, and only links out over https", () => {
    const publishers = SOURCES.map((source) => source.publisher).join(" ");
    expect(publishers).toContain("FCC");
    expect(publishers).toContain("BBC");
    expect(publishers).toContain("CNBC");
    expect(publishers).toContain("Spaceflight Now");
    for (const source of SOURCES) {
      expect(source.url.startsWith("https://")).toBe(true);
      expect(source.excerpt.length).toBeGreaterThan(40);
      expect(source.title.length).toBeGreaterThan(8);
    }
    expect(DEBATE.length).toBeGreaterThanOrEqual(3);
    for (const point of DEBATE) {
      expect(point.links.length).toBeGreaterThan(0);
      for (const link of point.links) expect(link.url.startsWith("https://")).toBe(true);
    }
  });
});
