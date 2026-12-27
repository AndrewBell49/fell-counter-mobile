import { DB_TYPE } from "../constants"
import { requireDb } from "../setup"

export async function insertExcludeSport(db: DB_TYPE, sport: string) {
  requireDb(db)
  await db.runAsync(
    `INSERT OR REPLACE INTO exclude_sports (sport)
      VALUES (?)`,
    [sport],
  )
}
