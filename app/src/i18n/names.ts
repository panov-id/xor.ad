// The names of countries and languages in the page's language. Chrome carries none for some of the app's languages (ka, hy ...): there
// Intl gives the bare code or falls to the browser's own language. names/<lang>.json holds them, taken from the full ICU (CLDR).
export type Names = { regions: Record<string, string>; languages: Record<string, string> };

/** What the browser says for the code in this language; undefined when it has no such language or no such name. */
function ofBrowser(lang: string, type: "region" | "language", code: string): string | undefined {
  try {
    if (!Intl.DisplayNames.supportedLocalesOf([lang]).length) return undefined;
    const name = new Intl.DisplayNames([lang], { type }).of(code);
    return name && name.toLowerCase() !== code.toLowerCase() ? name : undefined;
  } catch { return undefined; }
}

/** A country's name from its code: the browser's, else the app's own table; the code when neither has it. */
export function countryName(lang: string, cc: string | undefined, own?: Names): string {
  return cc ? ofBrowser(lang, "region", cc) ?? own?.regions[cc.toUpperCase()] ?? cc : "";
}
/** A language's name from its code, the same way; undefined when nobody has it. */
export function languageWord(lang: string, code: string, own?: Names): string | undefined {
  return ofBrowser(lang, "language", code) ?? own?.languages[code];
}
