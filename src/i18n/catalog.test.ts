import { describe, expect, it } from "vitest";
import { en } from "./en";
import { zhHans } from "./zh-Hans";
import type { Catalog } from "./types";

function paths(value: unknown, prefix = ""): string[] {
  if (Array.isArray(value)) return value.flatMap((item, index) => paths(item, `${prefix}[${index}]`));
  if (value !== null && typeof value === "object") {
    return Object.entries(value).flatMap(([key, child]) => paths(child, prefix ? `${prefix}.${key}` : key));
  }
  return [prefix];
}

function placeholders(value: string): string[] {
  return [...value.matchAll(/\{([A-Za-z0-9_]+)\}/g)].map((match) => match[1] ?? "").sort();
}

function leaves(value: unknown, prefix = ""): Array<[string, string]> {
  if (Array.isArray(value)) return value.flatMap((item, index) => leaves(item, `${prefix}[${index}]`));
  if (value !== null && typeof value === "object") {
    return Object.entries(value).flatMap(([key, child]) => leaves(child, prefix ? `${prefix}.${key}` : key));
  }
  return [[prefix, String(value)]];
}

describe("locale catalogs", () => {
  it("has the same keys and the same placeholders in both languages", () => {
    expect(paths(zhHans)).toEqual(paths(en));
    const english = new Map(leaves(en));
    for (const [path, text] of leaves(zhHans)) {
      expect(placeholders(text)).toEqual(placeholders(english.get(path) ?? ""));
      expect(text.trim().length).toBeGreaterThan(0);
    }
  });

  it("keeps the Chinese chrome in Chinese", () => {
    const copy: Catalog = zhHans;
    expect(copy.chrome.banner).toContain("批准");
    expect(copy.chrome.sources).toBe("来源");
    expect(copy.debate.heading).toBe("争议");
    expect(JSON.stringify(copy)).not.toContain("A grant is not a launch");
    expect(JSON.stringify(copy)).not.toContain("How many to draw");
    expect(JSON.stringify(copy)).not.toContain("License clock");
  });
});
