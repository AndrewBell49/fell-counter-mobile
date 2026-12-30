import { IGetBaggingActivities } from "../../types"
import { DB_TYPE, DEFAULT_INCLUDE_TRIG } from "../constants"
import { requireDb } from "../setup"

export async function getBaggingActivities(
  db: DB_TYPE,
  count: number,
): Promise<IGetBaggingActivities[]> {
  requireDb(db)

  return db.getAllAsync<IGetBaggingActivities>(
    `SELECT
       a.id,
       a.name,
       a.sport,
       a.distance,
       a.elevation,
       COUNT(b.id) AS bags,
       a.start_date AS date
     FROM activities a
     INNER JOIN bags b
       ON a.id = b.activity_id
     LEFT JOIN fells f
       ON b.fell_id = f.id
     WHERE COALESCE(a.sport, 'run') NOT IN (SELECT sport FROM exclude_sports)
       AND (
         f.trig = 0
         OR COALESCE(
           (SELECT value FROM settings WHERE key = 'include_trigs'),
           ?
         ) = '1'
       )
     GROUP BY a.id
     ORDER BY bags DESC, a.start_date DESC
     LIMIT ?`,
    [DEFAULT_INCLUDE_TRIG, count],
  )
}
