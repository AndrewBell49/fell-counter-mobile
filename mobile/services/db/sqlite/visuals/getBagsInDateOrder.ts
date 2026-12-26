import { IGetBagsInDateOrder } from "../../types"
import { DB_TYPE, DEFAULT_INCLUDE_TRIG } from "../constants"
import { requireDb } from "../setup"
import { fillMissingRows } from "./fillMissingRows"

export async function getBagsInDateOrder(
  db: DB_TYPE,
): Promise<IGetBagsInDateOrder[]> {
  requireDb(db)

  const rows = await db.getAllAsync<IGetBagsInDateOrder>(
    `SELECT 
       COUNT(*) AS bags,
       strftime('%m/%g', datetime(b.bag_date / 1000, 'unixepoch')) AS month
     FROM bags b
     LEFT JOIN fells f
       ON b.fell_id = f.id
     LEFT JOIN activities a
       ON b.activity_id = a.id
     WHERE b.bag_date IS NOT NULL
       AND (
         b.activity_id IS NULL
         OR COALESCE(a.sport, 'run') NOT IN (SELECT sport FROM exclude_sports)
       )
       AND (
         f.trig = 0
         OR COALESCE(
           (SELECT value FROM settings WHERE key = 'include_trigs'),
           ?
         ) = '1'
       )
     GROUP BY strftime('%m/%g', datetime(b.bag_date / 1000, 'unixepoch'))
     ORDER BY MIN(b.bag_date)`,
    [DEFAULT_INCLUDE_TRIG],
  )

  return fillMissingRows(rows, "month", (month) => ({ month, bags: 0 }))
}
