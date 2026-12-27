import { chunkArray } from "../chunk"
import { DB_TYPE, SQLITE_MAX_VARIABLES } from "../constants"
import { FellClassification } from "../schema"
import { requireDb } from "../setup"

const MAX_ROWS_PER_CHUNK = Math.floor(SQLITE_MAX_VARIABLES / 2)

export async function removeFellClassifications(
  db: DB_TYPE,
  fellClassifications: FellClassification[] | FellClassification,
) {
  requireDb(db)
  const items = Array.isArray(fellClassifications)
    ? fellClassifications
    : [fellClassifications]
  if (items.length === 0) return

  for (const chunk of chunkArray(items, MAX_ROWS_PER_CHUNK)) {
    const placeholders = chunk.map(() => `(?, ?)`).join(", ")
    const values = chunk.flatMap((fc) => [fc.fell_id, fc.classification_id])

    await db.runAsync(
      `DELETE FROM fell_classifications
       WHERE (fell_id, classification_id) IN (${placeholders})`,
      values,
    )
  }
}
