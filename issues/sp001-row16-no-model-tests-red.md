# SP001: security row 16, the DB suite is red because tests publish with no model

Session 52ebd450, 17.11.2026. Nothing committed. Handoff: memory `session-handoff-52ebd450.md`.

## Done
- Row 16 (owner 17.11): a link or a contact is refused by the rules before the model, with `offer: true`, wherever people write; with no model nothing is published. `relay/node/src/lib/moderator.ts`, `offerOf` in spots, lost, tables, profile, feed, chat_games, tables_word. Test `relay/node/test/offer_refusals.test.ts` 2 of 2, red on a break.
- WP-4 tests in `relay/node/test/moderator.test.ts` rewritten.
- Rows 8 and 10: `storage_exists.test.ts`, `vouchKey` in `rate_limit.test.ts`.
- Offer wording: `depth/web-platform/phrase.ts`, `web.offer.suggested` en/ru; `phrase.test.ts` 5 of 5.
- `docs/SECURITY_PLAN_RU/EN.md` rows 8 and 16.

## To do
1. Full DB run: 59 files, 597 passed, 121 failed; 13 suites red: legal_required, feed_publish, feed_verdict, offer_match, tables, tables_confirm, tables_solo, tables_gone, tables_pause, chat_games, your_turn, lost, spots. Cause: they publish with no model. Fix: a publish-stub model via `MODERATOR_URL` in `scripts/run-relay-database-tests.sh`; tests that need no model turn it off; rerun.
2. Offer button to the advertiser cabinet (ads flag) in app: Composer, EditName, NewTable, game word, spots, lost.
3. `run-relay-tests.sh`, `run-app-unit-tests.sh`, `check-app`, e2e of both brands.
4. Lenses on the 13 new or changed files (coverage 15 of 28).

## To check
- On the local stand a phrase with a link shows the offer words.
- `MODERATOR_URL` is set on dev and staging, otherwise nothing publishes there.
