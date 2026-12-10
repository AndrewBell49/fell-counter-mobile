import { chunkArray } from "../chunk"
import { DB_TYPE, SQLITE_MAX_VARIABLES } from "../constants"
import { Fell } from "../schema"
import { requireDb } from "../setup"

const COLUMNS_PER_ROW = 8 // id, name, elevation, latitude, longitude, country, trig, trig_attached
const MAX_ROWS_PER_CHUNK = Math.floor(SQLITE_MAX_VARIABLES / COLUMNS_PER_ROW)

export async function insertFells(db: DB_TYPE, fells: Fell[] | Fell) {
  requireDb(db)
  const items = Array.isArray(fells) ? fells : [fells]
  if (items.length === 0) return

  for (const chunk of chunkArray(items, MAX_ROWS_PER_CHUNK)) {
    const placeholders = chunk.map(() => `(?, ?, ?, ?, ?, ?, ?, ?)`).join(", ")
    const values = chunk.flatMap((f) => [
      f.id,
      f.name,
      f.elevation,
      f.latitude,
      f.longitude,
      f.country,
      f.trig ? 1 : 0,
      f.trig_attached ? 1 : 0,
    ])

    await db.runAsync(
      `INSERT INTO fells (id, name, elevation, latitude, longitude, country, trig, trig_attached)
       VALUES ${placeholders}
       ON CONFLICT(id) DO UPDATE SET
         name = excluded.name,
         elevation = excluded.elevation,
         latitude = excluded.latitude,
         longitude = excluded.longitude,
         country = excluded.country,
         trig = excluded.trig,
         trig_attached = excluded.trig_attached`,
      values,
    )
  }
}
