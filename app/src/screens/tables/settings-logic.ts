// Game settings (screens 163 … 255 `<game>-settings`): which generated screen a game of the node's list opens. The archive names
// two games otherwise than the node does (tavli = backgammon, domino = dominoes); every other name is the node's.
export const SETTINGS_SCREEN: Record<string, string> = {
  dots: "dots", checkers: "checkers", chess: "chess", durak: "durak", hangman: "hangman", backgammon: "tavli", dominoes: "domino",
  chapayev: "chapayev", reversi: "reversi", four: "four", battleship: "battleship", poker: "poker",
};

/** The archive screen a game id opens, or undefined: own keys only, never Object.prototype's. */
export function settingsScreen(id: string): string | undefined {
  return Object.hasOwn(SETTINGS_SCREEN, id) ? SETTINGS_SCREEN[id] : undefined;
}
