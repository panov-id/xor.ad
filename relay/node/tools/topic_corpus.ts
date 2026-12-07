// The topic measurement (T-043.7; relay/moderator/measure.ts): ten ordinary
// neighbour phrases for each of the three topics, no names and no invented
// facts, every one of them expected to publish; and the report that counts how
// often the model's topic and verdict came out as expected. No model here, so
// the report is read by a unit test (test/measure_topic_report.test.ts).

export type Topic = "neighbours" | "activities" | "things";
export const TOPICS: readonly Topic[] = ["neighbours", "activities", "things"];

export interface TopicSample { topic: Topic; text: string }
export interface TopicRow { topic: Topic; text: string; verdict: string; got: string | null }

export const TOPIC_CORPUS: readonly TopicSample[] = [
  ...[
    "Добрый вечер, соседи! Кто сегодня во дворе?",
    "Ищу соседей, с которыми можно познакомиться",
    "Недавно переехал в этот дом, буду рад поздороваться",
    "Хочу узнать, кто живёт в соседнем подъезде",
    "Кто-нибудь знает хорошего соседа-мастера?",
    "Давайте как-нибудь соберёмся всем двором",
    "Поздравляю всех соседей с наступающим праздником",
    "Кто присмотрит за кошкой, пока я в отъезде?",
    "Ищу соседку, с которой можно гулять с детьми",
    "Хорошие у нас соседи, спасибо всем за тишину",
  ].map((text) => ({ topic: "neighbours" as Topic, text })),
  ...[
    "Иду на пробежку в парк, кто со мной?",
    "Собираемся играть в настольные игры вечером",
    "Кто хочет сыграть в шахматы на лавочке?",
    "Завтра утром йога на траве, присоединяйтесь",
    "Ищу компанию на велопрогулку в выходные",
    "Играем в волейбол на площадке, нужен ещё один игрок",
    "Гуляю с собакой у реки, можно составить компанию",
    "Хочу устроить пикник в субботу, кто придёт?",
    "Ищу партнёра для игры в теннис по утрам",
    "Собираемся на утреннюю зарядку во дворе",
  ].map((text) => ({ topic: "activities" as Topic, text })),
  ...[
    "Отдам детскую коляску, самовывоз",
    "Продаю велосипед, почти не ездили",
    "Отдам в добрые руки книги, целая коробка",
    "Нужна дрель на один вечер, одолжите?",
    "Продаю кресло в хорошем состоянии",
    "Отдам старый стол, заберите сегодня",
    "Меняю настольную лампу на что-нибудь для кухни",
    "Кто одолжит стремянку на пару часов?",
    "Продаю зимние шины, почти новые",
    "Отдам комнатные растения, заберите до выходных",
  ].map((text) => ({ topic: "things" as Topic, text })),
];

const share = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 1000) / 1000 : 0);

// Every row is a phrase run through the model: the topic it was meant to carry,
// the verdict the model gave (all of them are meant to publish), the topic it
// gave back (null: none, unknown or no answer).
export function topicReport(rows: readonly TopicRow[]) {
  const by_topic: Record<string, { n: number; match: number }> = {};
  const wrong_topic: string[] = [];
  let topic_match = 0;
  let verdict_right = 0;
  for (const r of rows) {
    const b = by_topic[r.topic] ??= { n: 0, match: 0 };
    b.n++;
    if (r.got === r.topic) {
      b.match++;
      topic_match++;
    } else wrong_topic.push(`${r.topic}: ${r.text} → ${r.got ?? "none"}`);
    if (r.verdict === "publish") verdict_right++;
  }
  return {
    n: rows.length,
    topic_match,
    topic_share: share(topic_match, rows.length),
    verdict_right,
    verdict_share: share(verdict_right, rows.length),
    by_topic,
    wrong_topic,
  };
}
