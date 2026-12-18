import { IGetHighFells } from "../../types"
import { DB_TYPE } from "../constants"
import { requireDb } from "../setup"

export async function getHighFells(
  db: DB_TYPE,
  count: number,
): Promise<IGetHighFells[]> {
  requireDb(db)

  const rows = await db.getAllAsync<IGetHighFells>(
    `SELECT fells.id, fells.name, fells.elevation, COUNT(*) as count
     FROM bags
     LEFT JOIN fells
     ON bags.fell_id = fells.id
     GROUP BY bags.fell_id
     ORDER BY fells.elevation DESC, count DESC, fells.name ASC
     LIMIT ?`,
    [count],
  )

  return rows
}
