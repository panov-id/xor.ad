// The search over «Me → Language» (T-090.10), the pure part: a language answers to its own name, to its name in the language of the page
// (i18n's languageOf, nothing is asked over the net) and to its code. Case and accents do not matter.
const flat = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase();

export function findLangs(q: string, all: readonly string[], own: (lang: string) => string, named: (lang: string) => string | undefined): string[] {
  const want = flat(q.trim());
  if (!want) return [...all];
  return all.filter((lang) => lang.startsWith(want) || [own(lang), named(lang) ?? ""].some((n) => flat(n).includes(want)));
}
