import { chunkArray } from "../chunk"
import { DB_TYPE, SQLITE_MAX_VARIABLES } from "../constants"
import { Classification } from "../schema"
import { requireDb } from "../setup"

const COLUMNS_PER_ROW = 3 // id, name, description
const MAX_ROWS_PER_CHUNK = Math.floor(SQLITE_MAX_VARIABLES / COLUMNS_PER_ROW)

export async function insertClassifications(
  db: DB_TYPE,
  classifications: Classification[] | Classification,
) {
  requireDb(db)
  const items = Array.isArray(classifications)
    ? classifications
    : [classifications]
  if (items.length === 0) return

  for (const chunk of chunkArray(items, MAX_ROWS_PER_CHUNK)) {
    const placeholders = chunk.map(() => `(?, ?, ?)`).join(", ")
    const values = chunk.flatMap((c) => [c.id, c.name, c.description])

    await db.runAsync(
      `INSERT INTO classifications (id, name, description)
       VALUES ${placeholders}
       ON CONFLICT(id) DO UPDATE SET
         name = excluded.name,
         description = excluded.description`,
      values,
    )
  }
}
