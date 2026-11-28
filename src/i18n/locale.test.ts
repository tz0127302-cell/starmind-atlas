import { describe, expect, it } from "vitest";
import { LOCALE_STORAGE_KEY, detectLocale, persistLocale, readStoredLocale, resolveInitialLocale } from "./locale";
function memory() {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value);
    },
  };
}

describe("browser language default", () => {
  it("chooses Chinese when any preferred language starts with zh", () => {
    expect(detectLocale(["zh-CN"])).toBe("zh-Hans");
    expect(detectLocale(["zh-Hans"])).toBe("zh-Hans");
    expect(detectLocale(["en-US", "zh"])).toBe("zh-Hans");
    expect(detectLocale(["ZH-TW", "en"])).toBe("zh-Hans");
  });

  it("chooses English otherwise", () => {
    expect(detectLocale(["en-US"])).toBe("en");
    expect(detectLocale(["fr-FR", "de"])).toBe("en");
    expect(detectLocale([])).toBe("en");
  });
});

describe("saved choice", () => {
  it("persists a manual choice and then ignores the browser language", () => {
    const storage = memory();
    expect(readStoredLocale(storage)).toBeNull();
    expect(resolveInitialLocale(null, ["zh-CN"])).toBe("zh-Hans");

    persistLocale(storage, "en");
    const saved = readStoredLocale(storage);
    expect(saved).toBe("en");
    expect(resolveInitialLocale(saved, ["zh-CN", "zh-Hans"])).toBe("en");

    persistLocale(storage, "zh-Hans");
    expect(resolveInitialLocale(readStoredLocale(storage), ["en-US"])).toBe("zh-Hans");
  });

  it("ignores a corrupt saved value and falls back to the browser", () => {
    expect(resolveInitialLocale("zh", ["en-US"])).toBe("en");
    expect(resolveInitialLocale("english", ["zh-CN"])).toBe("zh-Hans");
  });

  it("keeps a stable storage key for the inline boot script", () => {
    expect(LOCALE_STORAGE_KEY).toBe("starmind-atlas.locale");
  });
});
