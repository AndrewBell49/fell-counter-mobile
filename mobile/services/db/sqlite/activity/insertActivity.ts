import { chunkArray } from "../chunk"
import { DB_TYPE, SQLITE_MAX_VARIABLES } from "../constants"
import { Activity } from "../schema"
import { requireDb } from "../setup"

const COLUMNS_PER_ROW = 12 // id, name, description, distance, elapsed_time, moving_time, elevation, sport, start_date, average_speed, max_speed, summary_polyline
const MAX_ROWS_PER_CHUNK = Math.floor(SQLITE_MAX_VARIABLES / COLUMNS_PER_ROW)

export async function insertActivities(
  db: DB_TYPE,
  activities: Activity[] | Activity,
) {
  requireDb(db)
  const items = Array.isArray(activities) ? activities : [activities]
  if (items.length === 0) return

  for (const chunk of chunkArray(items, MAX_ROWS_PER_CHUNK)) {
    const placeholders = chunk
      .map(() => `(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .join(", ")
    const values = chunk.flatMap((a) => [
      a.id,
      a.name,
      a.description ?? null,
      a.distance,
      a.elapsed_time,
      a.moving_time,
      a.elevation,
      a.sport,
      a.start_date,
      a.average_speed ?? null,
      a.max_speed ?? null,
      a.summary_polyline ?? null,
    ])

    await db.runAsync(
      `INSERT OR REPLACE INTO activities (id, name, description, distance, elapsed_time, moving_time, elevation, sport, start_date, average_speed, max_speed, summary_polyline)
     VALUES ${placeholders}`,
      values,
    )
  }
}
