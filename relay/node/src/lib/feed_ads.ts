// Who sees ads (venue offer cards) in the feed — T-054, owner decision 07.12:
// only a regular, one who has opened MORE than ADS_REGULAR_CHATS conversations
// over all time (identity_stats.chats_opened, +1 in routes/matches.ts). A person
// who has only just registered sees none. The count is never sent to the client.

// docs/facts/limits.tsv ads.regular.chats
export const ADS_REGULAR_CHATS = 10;

export function seesAds(chatsOpened: number): boolean {
  return Number.isFinite(chatsOpened) && chatsOpened > ADS_REGULAR_CHATS;
}
