import { en } from "./en";
import type { Catalog, Locale } from "./types";
import { zhHans } from "./zh-Hans";

export type { Catalog, Locale } from "./types";
export { fill } from "./fill";
export { LOCALE_STORAGE_KEY, detectLocale, persistLocale, readStoredLocale, resolveInitialLocale } from "./locale";

const CATALOGS: Record<Locale, Catalog> = {
  en,
  "zh-Hans": zhHans,
};

export function getCatalog(locale: Locale): Catalog {
  return CATALOGS[locale];
}
