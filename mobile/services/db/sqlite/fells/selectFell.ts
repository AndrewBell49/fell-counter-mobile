import { DB_TYPE } from "../constants"
import { Fell } from "../schema"
import { requireDb } from "../setup"

export async function getFellsByIds(
  db: DB_TYPE,
  fellIds: number[],
): Promise<Fell[]> {
  requireDb(db)

  const rows = await db.getAllAsync<Fell>(
    "SELECT * FROM fells WHERE id IN (?)",
    [fellIds.join(",")],
  )

  return rows
}
