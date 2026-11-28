import type { Locale } from "./types";

/** Keep in sync with the inline script in index.html. */
export const LOCALE_STORAGE_KEY = "starmind-atlas.locale";

export interface LocaleStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function isLocale(value: string | null | undefined): value is Locale {
  return value === "en" || value === "zh-Hans";
}

export function detectLocale(languages: readonly string[]): Locale {
  for (const language of languages) {
    if (language.toLowerCase().startsWith("zh")) return "zh-Hans";
  }
  return "en";
}

export function readStoredLocale(storage: Pick<LocaleStorage, "getItem">): Locale | null {
  const stored = storage.getItem(LOCALE_STORAGE_KEY);
  return isLocale(stored) ? stored : null;
}

export function persistLocale(storage: Pick<LocaleStorage, "setItem">, locale: Locale): void {
  storage.setItem(LOCALE_STORAGE_KEY, locale);
}

/** A saved choice always wins. Otherwise follow the browser language list. */
export function resolveInitialLocale(stored: string | null, languages: readonly string[]): Locale {
  if (isLocale(stored)) return stored;
  return detectLocale(languages);
}
