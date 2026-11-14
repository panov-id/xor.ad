// Tables whose time ran out (screen 85, owner 12.11.2026 «Срок на узле»): everyone
// still seated stands up the way a leaver does (lib/tables.ts leaveTable: the
// relay hears seat_left, the game drops the seat), and the last one out closes
// the table. One transaction per table, so a long backlog never holds one lock.

import { transaction } from "./db.ts";
import { leaveTable } from "./tables.ts";
import { inc } from "./metrics.ts";

const MAX_TABLES = 500;

// The minutes a table may be opened for (POST /tables `open_for`).
export const OPEN_FOR = [30, 60, 120, 240] as const;

export async function sweepExpiredTables(): Promise<number> {
  let closed = 0;
  for (let i = 0; i < MAX_TABLES; i++) {
    const done = await transaction<boolean>(async (run) => {
      const [table] = await run<{ id: string }>(
        `SELECT id FROM tables WHERE closed_at IS NULL AND open_until IS NOT NULL AND open_until <= now()
          ORDER BY open_until LIMIT 1 FOR UPDATE SKIP LOCKED`,
      );
      if (!table) return false;
      const seated = await run<{ identity: string }>(
        `SELECT identity FROM table_seats WHERE table_id = $1 AND left_at IS NULL`,
        [table.id],
      );
      for (const s of seated) await leaveTable(run, s.identity);
      // nobody was seated, or a seat was already gone: the table closes all the same
      await run(`UPDATE tables SET closed_at = now() WHERE id = $1 AND closed_at IS NULL`, [table.id]);
      return true;
    });
    if (!done) break;
    closed++;
  }
  if (closed > 0) inc("relay_table_expired_total", {}, closed);
  return closed;
}
