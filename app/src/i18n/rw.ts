// The redesign's words, one file per section (T-090.2), read by say() after the app's own (i18n.ts).
import type { Dicts } from "../i18n-core.ts";
import { COMMON } from "./rw-common.ts";
import { ENTRY } from "./rw-entry.ts";
import { FEED } from "./rw-feed.ts";
import { LOST } from "./rw-lost.ts";
import { ME } from "./rw-me.ts";
import { MOVE } from "./rw-move.ts";
import { OFFERS } from "./rw-offers.ts";
import { SPOTS } from "./rw-spots.ts";
import { TABLES } from "./rw-tables.ts";
import { TALKS } from "./rw-talks.ts";

export const RW: Record<string, Dicts> = { common: COMMON, entry: ENTRY, feed: FEED, talks: TALKS, tables: TABLES, lost: LOST, spots: SPOTS, me: ME, move: MOVE, offers: OFFERS };
