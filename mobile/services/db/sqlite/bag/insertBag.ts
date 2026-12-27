import { chunkArray } from "../chunk"
import { DB_TYPE, SQLITE_MAX_VARIABLES } from "../constants"
import { Bag } from "../schema"
import { requireDb } from "../setup"

const COLUMNS_PER_ROW = 5 // id, fell_id, activity_id, bag_date, manual
const MAX_ROWS_PER_CHUNK = Math.floor(SQLITE_MAX_VARIABLES / COLUMNS_PER_ROW)

export async function insertBags(db: DB_TYPE, bags: Bag[] | Bag) {
  requireDb(db)
  const items = Array.isArray(bags) ? bags : [bags]
  if (items.length === 0) return

  for (const chunk of chunkArray(items, MAX_ROWS_PER_CHUNK)) {
    const placeholders = chunk.map(() => `(?, ?, ?, ?, ?)`).join(", ")
    const values = chunk.flatMap((b) => [
      b.id,
      b.fell_id,
      b.activity_id,
      b.bag_date,
      b.manual,
    ])

    await db.runAsync(
      `INSERT INTO bags (id, fell_id, activity_id, bag_date, manual)
       VALUES ${placeholders}
       ON CONFLICT(id) DO UPDATE SET
         fell_id = excluded.fell_id,
         activity_id = excluded.activity_id,
         bag_date = excluded.bag_date,
         manual = excluded.manual`,
      values,
    )
  }
}

export async function insertBag(db: DB_TYPE, bag: Omit<Bag, "id">) {
  requireDb(db)

  const result = await db.runAsync(
    `INSERT OR REPLACE INTO bags (id, fell_id, activity_id, bag_date, manual)
     VALUES (
       COALESCE((SELECT MIN(id) FROM bags WHERE id < 0), 0) - 1,
       ?, ?, ?, ?
     )`,
    [bag.fell_id, bag.activity_id, bag.bag_date, bag.manual],
  )
  return result.lastInsertRowId
}

export async function updateBagId(
  db: DB_TYPE,
  currentId: number,
  newId: number,
) {
  requireDb(db)

  await db.runAsync(
    `UPDATE bags
     SET id = ?
     WHERE id = ?`,
    [newId, currentId],
  )
}
