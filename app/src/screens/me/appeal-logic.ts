// newdesign4 146: the reason's field (the archive's «64 / 500»): at most 500 characters.
export const APPEAL_MAX = 500;
export const appealText = (v: string): string => v.slice(0, APPEAL_MAX);
export const appealCount = (v: string): string => `${[...v].length} / ${APPEAL_MAX}`;
