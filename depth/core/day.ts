// A day in the page's language. Chrome carries no month names for some of the app's languages (az be hy ka kk ky tg uz, by its build): Intl then
// writes "M12 8", a sign nobody reads. Such a day is said in numbers, as those languages write it: "08.12".

/** What Intl wrote, or the day in numbers when it had no name for the month. */
export const namedDay = (written: string, at: Date): string =>
  /\bM\d\d\b/.test(written) ? `${String(at.getDate()).padStart(2, "0")}.${String(at.getMonth() + 1).padStart(2, "0")}` : written;

/** "12 Oct", "12 ноября": the day and its month. */
export const dayOf = (lang: string, at: Date, month: "short" | "long"): string =>
  namedDay(Intl.DateTimeFormat.supportedLocalesOf([lang]).length ? new Intl.DateTimeFormat(lang, { day: "numeric", month }).format(at) : "M00", at);
