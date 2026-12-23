// T-083.1: the crowd the design walk (scripts/app-walk-lost/walk.mjs t082, app/design-audit/fill.mjs) puts on the node before
// its frames. The plan is data (crowd-plan.json); this test keeps it fit: enough people, in the age band of whoever shoots
// (an age band hides the rest: scripts/flow/crowd.mjs:1455-1470), enough phrases of every length and language, tables with guests.
// scripts/run-app-unit-tests.sh, node:test (node --experimental-strip-types).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { ageBand, graphemeCount } from "../../../depth/core/limits.ts";

type Plan = {
  viewerAge: number; place: { lat: number; lon: number; name: string };
  people: { name: string; age: number; lang: string }[];
  phrases: { by: number; lang: string; text: string }[];
  tables: { game: string; maker: number; name: string; seats: number; guests: number[] }[];
  likes: { by: number; of: number }[];
  chats: { a: number; b: number; lines: { from: number; text: string }[] }[];
  meet: { owner: number[]; neighbour: number[] }; meetLines: string[];
};
const plan: Plan = JSON.parse(readFileSync(new URL("./crowd-plan.json", import.meta.url), "utf8"));
const emoji = /\p{Extended_Pictographic}/u;
const PHRASE_MAX = 128;   // the node's phrase_length (relay/node/src/routes/feed.ts:50)

test("crowd plan: 10+ people, distinct names, every one in the age band of the person who shoots", () => {
  assert.ok(plan.people.length >= 10, `the crowd has ${plan.people.length} people, want 10 or more`);
  assert.equal(new Set(plan.people.map((p) => p.name)).size, plan.people.length, "two people share a name");
  const band = ageBand(plan.viewerAge);
  for (const p of plan.people) {
    assert.ok(p.age >= band.low && (band.high === null || p.age <= band.high), `${p.name} is ${p.age}: outside the band ${band.low}..${band.high} of a ${plan.viewerAge}-year-old, the node would hide them`);
  }
});

test("crowd plan: 20+ distinct phrases, short and long, 4+ languages, with emoji and without", () => {
  const ph = plan.phrases;
  assert.ok(ph.length >= 20, `the plan has ${ph.length} phrases, want 20 or more`);
  assert.equal(new Set(ph.map((p) => p.text)).size, ph.length, "two phrases are the same text");
  const len = ph.map((p) => graphemeCount(p.text));
  assert.ok(len.every((n) => n >= 1 && n <= PHRASE_MAX), `a phrase is longer than ${PHRASE_MAX} or empty: ${len.join(",")}`);
  assert.ok(len.filter((n) => n <= 25).length >= 4, "fewer than 4 short phrases (25 signs or less)");
  assert.ok(len.filter((n) => n >= 100).length >= 4, "fewer than 4 long phrases (100 signs or more)");
  const langs = new Set(ph.map((p) => p.lang));
  assert.ok(langs.size >= 4, `phrases in ${langs.size} languages (${[...langs].join(",")}), want 4 or more`);
  assert.ok(ph.filter((p) => emoji.test(p.text)).length >= 4, "fewer than 4 phrases with an emoji");
  assert.ok(ph.filter((p) => !emoji.test(p.text)).length >= 4, "fewer than 4 phrases without an emoji");
  for (const p of ph) assert.ok(Number.isInteger(p.by) && p.by >= 0 && p.by < plan.people.length, `a phrase by ${p.by}: no such person`);
  assert.ok(new Set(ph.map((p) => p.by)).size >= 10, "phrases of fewer than 10 different people");
});

test("crowd plan: 4+ tables of different games, each with guests, seats within the game", () => {
  const t = plan.tables;
  assert.ok(t.length >= 4, `the plan has ${t.length} tables, want 4 or more`);
  assert.ok(new Set(t.map((x) => x.game)).size >= 4, "fewer than 4 different games");
  assert.ok(t.filter((x) => x.guests.length > 0).length >= 4, "fewer than 4 tables with guests");
  for (const x of t) {
    assert.ok(x.guests.length + 1 <= x.seats, `${x.name}: ${x.guests.length + 1} people for ${x.seats} seats`);
    for (const g of [x.maker, ...x.guests]) assert.ok(g >= 0 && g < plan.people.length, `${x.name}: no person ${g}`);
    assert.ok(!x.guests.includes(x.maker), `${x.name}: the maker sits as a guest too`);
  }
  assert.ok(t.some((x) => x.guests.length + 1 < x.seats), "every table is full: the open list would hide it");
});

test("crowd plan: 4+ tables where two or more sit and a seat stays free, nobody at two tables", () => {
  // a full table is not in the neighbours' open list (relay/node/src/lib/tables_feed.ts visibleTables), and the node seats a person at one table
  const shown = plan.tables.filter((x) => x.guests.length >= 1 && x.guests.length + 1 < x.seats);
  assert.ok(shown.length >= 4, `${shown.length} tables have two or more people and a free seat, want 4 or more`);
  const sitters = plan.tables.flatMap((x) => [x.maker, ...x.guests]);
  assert.equal(new Set(sitters).size, sitters.length, "one person sits at two tables");
});

test("crowd plan: 3+ likes of other people's phrases and chats of pairs who like each other", () => {
  assert.ok(plan.likes.length >= 3, `the plan has ${plan.likes.length} likes, want 3 or more`);
  for (const l of plan.likes) {
    assert.ok(plan.phrases[l.of], `a like of phrase ${l.of}: no such phrase`);
    assert.notEqual(plan.phrases[l.of].by, l.by, `person ${l.by} likes their own phrase ${l.of}`);
  }
  const likes = (a: number, b: number) => plan.likes.some((l) => l.by === a && plan.phrases[l.of].by === b);
  assert.ok(plan.chats.length >= 2, "fewer than 2 chats");
  for (const c of plan.chats) {
    assert.ok(likes(c.a, c.b) && likes(c.b, c.a), `chat ${c.a}-${c.b}: no mutual like, the node opens no talk`);
    assert.ok(c.lines.length >= 2 && c.lines.every((x) => x.from === c.a || x.from === c.b), `chat ${c.a}-${c.b}: fewer than 2 lines or a stranger speaks`);
  }
});

test("crowd plan: 3+ people of the crowd for each shooter to talk with, other people for each, 3 lines to say", () => {
  const { owner, neighbour } = plan.meet;
  assert.ok(owner.length >= 3 && neighbour.length >= 3, `talks: ${owner.length} for the owner, ${neighbour.length} for the neighbour, want 3 or more each`);
  const all = [...owner, ...neighbour];
  assert.equal(new Set(all).size, all.length, "one person talks with both shooters");
  for (const i of all) {
    assert.ok(plan.people[i], `meet: no person ${i}`);
    assert.ok(plan.phrases.some((p) => p.by === i), `meet: person ${i} has no phrase for the shooter to like back`);
  }
  assert.equal(plan.meetLines.length, 3, "meetLines are three lines: crowd, shooter, crowd");
});
