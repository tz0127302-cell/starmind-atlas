import { describe, expect, it } from "vitest";
import { chooseDefaultCount } from "./device";

describe("default density", () => {
  it("keeps a full million off the first frame", () => {
    expect(chooseDefaultCount({ coarse: false, narrow: false, memoryGb: 16, cores: 8 })).toBe(100_000);
  });

  it("drops to ten thousand on a small or coarse device", () => {
    expect(chooseDefaultCount({ coarse: true, narrow: false, memoryGb: 8, cores: 8 })).toBe(10_000);
    expect(chooseDefaultCount({ coarse: false, narrow: true, memoryGb: 8, cores: 8 })).toBe(10_000);
    expect(chooseDefaultCount({ coarse: false, narrow: false, memoryGb: 4, cores: 8 })).toBe(10_000);
    expect(chooseDefaultCount({ coarse: false, narrow: false, memoryGb: 8, cores: 4 })).toBe(10_000);
  });
});
