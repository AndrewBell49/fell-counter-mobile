import { ActivityFromSearch } from "@/services/strava/search"
import { DB_TYPE, SEARCH_LIMIT } from "../constants"
import { Activity } from "../schema"
import { requireDb } from "../setup"

export async function searchActivities(
  db: DB_TYPE,
  search: string,
): Promise<ActivityFromSearch[]> {
  requireDb(db)

  const contains = `%${search}%`
  const startsWith = `${search}%`

  const rows = await db.getAllAsync<ActivityFromSearch>(
    `SELECT id, name, description, start_date AS date
     FROM activities
     WHERE name LIKE ?
     OR description LIKE ?
     ORDER BY CASE WHEN name LIKE ? THEN 0 ELSE 1 END,
     date DESC,
     CASE WHEN description LIKE ? THEN 0 ELSE 1 END,
     name
     LIMIT ?`,
    [contains, contains, startsWith, startsWith, SEARCH_LIMIT],
  )

  return rows
}

export async function getActivityById(
  db: DB_TYPE,
  activityId: number,
): Promise<Activity | null> {
  requireDb(db)

  const row = await db.getFirstAsync<Activity>(
    "SELECT * FROM activities WHERE id = ?",
    [activityId],
  )

  return row
}
