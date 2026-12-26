import { IGetCountryBag } from "../../types"
import { DB_TYPE, DEFAULT_INCLUDE_TRIG } from "../constants"
import { requireDb } from "../setup"

export async function getBagsByCountry(db: DB_TYPE): Promise<IGetCountryBag[]> {
  requireDb(db)

  const rows = await db.getAllAsync<IGetCountryBag>(
    `SELECT COUNT(DISTINCT b.fell_id) AS count, f.country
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
       )
     GROUP BY f.country`,
    [DEFAULT_INCLUDE_TRIG],
  )

  return rows
}
