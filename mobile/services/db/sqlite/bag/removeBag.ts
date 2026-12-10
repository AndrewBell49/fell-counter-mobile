import { chunkArray } from "../chunk"
import { DB_TYPE, SQLITE_MAX_VARIABLES } from "../constants"
import { requireDb } from "../setup"

export async function removeBags(db: DB_TYPE, bagIds: number[] | number) {
  requireDb(db)
  const ids = Array.isArray(bagIds) ? bagIds : [bagIds]
  if (ids.length === 0) return

  for (const chunk of chunkArray(ids, SQLITE_MAX_VARIABLES)) {
    const placeholders = chunk.map(() => `?`).join(", ")
    await db.runAsync(`DELETE FROM bags WHERE id IN (${placeholders})`, chunk)
  }
}
