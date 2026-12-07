// Screen 30 (owner 29.11, question 30): the line under the QR sheet's title — «district · distance» from the chosen place
// to the QR's point; with no chosen place its own words (no distance from the fallback point, as farWord keeps it).
import type { Place } from "../place.ts";
import { farWord } from "./talks/talks-logic.ts";

type Say = (key: string, vars?: Record<string, string | number>) => string;

export function qrWhere(at: { lat: number; lon: number }, place: Place, say: Say): { where: string; hasWhere: boolean } {
  const far = farWord(place, at.lat, at.lon, say);
  return { where: place.chosen && far ? `${place.name} · ${far}` : say("app.qr.no_place"), hasWhere: true };
}
