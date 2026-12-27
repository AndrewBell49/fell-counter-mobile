import { DB_TYPE } from "../constants"
import { requireDb } from "../setup"

export async function deleteExcludeSport(db: DB_TYPE, sport: string) {
  requireDb(db)
  await db.runAsync(
    `DELETE FROM exclude_sports
     WHERE sport = ?`,
    [sport],
  )
}
