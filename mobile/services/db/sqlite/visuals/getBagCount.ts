import { IGetBagCount } from "../../types"
import { DB_TYPE, DEFAULT_INCLUDE_TRIG } from "../constants"
import { requireDb } from "../setup"

export async function getBagCount(db: DB_TYPE): Promise<IGetBagCount> {
  requireDb(db)
  const result = await db.getFirstAsync<IGetBagCount>(
    `SELECT COUNT(*) AS count, COUNT(DISTINCT b.fell_id) AS distinctCount
     FROM bags b
     LEFT JOIN fells f
       ON b.fell_id = f.id
     LEFT JOIN activities a
       ON b.activity_id = a.id
     WHERE (
         b.activity_id IS NULL
         OR COALESCE(a.sport, 'run') NOT IN (SELECT sport FROM exclude_sports)
       )
       AND (
         f.trig = 0
         OR COALESCE(
           (SELECT value FROM settings WHERE key = 'include_trigs'),
           ?
         ) = '1'
       )`,
    [DEFAULT_INCLUDE_TRIG],
  )
  return {
    count: result?.count ?? 0,
    distinctCount: result?.distinctCount ?? 0,
  }
}
