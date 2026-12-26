// The search over «Me → Language» (T-090.10), the pure part: a language answers to its own name, to its name in the language of the page
// (the browser's own list, nothing is asked over the net) and to its code. Case and accents do not matter.
const flat = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase();

export function findLangs(q: string, all: readonly string[], own: (lang: string) => string, page: string): string[] {
  const want = flat(q.trim());
  if (!want) return [...all];
  let names: Intl.DisplayNames | null = null;
  try { names = new Intl.DisplayNames([page], { type: "language" }); } catch { /* an old browser: the own names and the codes are left */ }
  const named = (lang: string) => { try { return names?.of(lang) ?? ""; } catch { return ""; } };
  return all.filter((lang) => lang.startsWith(want) || [own(lang), named(lang)].some((n) => flat(n).includes(want)));
}
