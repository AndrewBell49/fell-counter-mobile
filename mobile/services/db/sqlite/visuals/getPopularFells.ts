import { IGetPopularFells } from "../../types"
import { DB_TYPE, DEFAULT_INCLUDE_TRIG } from "../constants"
import { requireDb } from "../setup"

export async function getPopularFells(
  db: DB_TYPE,
  count: number,
): Promise<IGetPopularFells[]> {
  requireDb(db)

  const rows = await db.getAllAsync<IGetPopularFells>(
    `SELECT fells.id, fells.name, fells.elevation, COUNT(*) as count, fells.country
     FROM bags
     LEFT JOIN fells
       ON bags.fell_id = fells.id
     LEFT JOIN activities a
       ON bags.activity_id = a.id
     WHERE (
         bags.activity_id IS NULL
         OR COALESCE(a.sport, 'run') NOT IN (SELECT sport FROM exclude_sports)
       )
       AND (
         fells.trig = 0
         OR COALESCE(
           (SELECT value FROM settings WHERE key = 'include_trigs'),
           ?
         ) = '1'
       )
     GROUP BY bags.fell_id
     ORDER BY count DESC, fells.elevation DESC, fells.name ASC
     LIMIT ?`,
    [DEFAULT_INCLUDE_TRIG, count],
  )

  return rows
}
