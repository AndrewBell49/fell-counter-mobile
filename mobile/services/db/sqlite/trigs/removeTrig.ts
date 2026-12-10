import { chunkArray } from "../chunk"
import { DB_TYPE, SQLITE_MAX_VARIABLES } from "../constants"
import { requireDb } from "../setup"

export async function removeTrigs(db: DB_TYPE, fellIds: number[]) {
  requireDb(db)
  if (fellIds.length === 0) return

  for (const chunk of chunkArray(fellIds, SQLITE_MAX_VARIABLES)) {
    const placeholders = chunk.map(() => "?").join(", ")
    await db.runAsync(
      `DELETE FROM trigs WHERE fell_id IN (${placeholders})`,
      chunk,
    )
  }
}
