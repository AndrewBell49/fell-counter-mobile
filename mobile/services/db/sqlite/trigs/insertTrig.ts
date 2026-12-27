import { chunkArray } from "../chunk"
import { DB_TYPE, SQLITE_MAX_VARIABLES } from "../constants"
import { Trig } from "../schema"
import { requireDb } from "../setup"

const COLUMNS_PER_ROW = 8 // fell_id, trigpointing_id, waypoint, category_code, condition, county, town, approximate_elevation
const MAX_ROWS_PER_CHUNK = Math.floor(SQLITE_MAX_VARIABLES / COLUMNS_PER_ROW)

export async function insertTrigs(db: DB_TYPE, trigs: Trig[] | Trig) {
  requireDb(db)
  const items = Array.isArray(trigs) ? trigs : [trigs]
  if (items.length === 0) return

  for (const chunk of chunkArray(items, MAX_ROWS_PER_CHUNK)) {
    const placeholders = chunk.map(() => `(?, ?, ?, ?, ?, ?, ?, ?)`).join(", ")
    const values = chunk.flatMap((trig) => [
      trig.fell_id,
      trig.trigpointing_id,
      trig.waypoint,
      trig.category_code,
      trig.condition,
      trig.county,
      trig.town,
      trig.approximate_elevation,
    ])

    await db.runAsync(
      `INSERT INTO trigs (
        fell_id,
        trigpointing_id,
        waypoint,
        category_code,
        condition,
        county,
        town,
        approximate_elevation
      )
      VALUES ${placeholders}
      ON CONFLICT(trigpointing_id) DO UPDATE SET
        fell_id = excluded.fell_id,
        waypoint = excluded.waypoint,
        category_code = excluded.category_code,
        condition = excluded.condition,
        county = excluded.county,
        town = excluded.town,
        approximate_elevation = excluded.approximate_elevation`,
      values,
    )
  }
}
