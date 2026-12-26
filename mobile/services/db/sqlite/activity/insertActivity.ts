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
      `INSERT INTO activities (
         id, name, description, distance, elapsed_time, moving_time,
         elevation, sport, start_date, average_speed, max_speed, summary_polyline
       )
       VALUES ${placeholders}
       ON CONFLICT(id) DO UPDATE SET
         name = excluded.name,
         description = excluded.description,
         distance = excluded.distance,
         elapsed_time = excluded.elapsed_time,
         moving_time = excluded.moving_time,
         elevation = excluded.elevation,
         sport = excluded.sport,
         start_date = excluded.start_date,
         average_speed = excluded.average_speed,
         max_speed = excluded.max_speed,
         summary_polyline = excluded.summary_polyline`,
      values,
    )
  }
}
