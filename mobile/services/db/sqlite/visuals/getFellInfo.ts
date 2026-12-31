import { IGetFellInfo } from "../../types"
import { DB_TYPE } from "../constants"
import { Category, Condition } from "../schema"
import { requireDb } from "../setup"

export async function getFellInfo(
  fellId: number,
  db: DB_TYPE,
): Promise<IGetFellInfo | undefined> {
  requireDb(db)

  const [fell, bagRows, classificationRows, trigRows] = await Promise.all([
    db.getFirstAsync<{
      name: string
      elevation: number
      latitude: number
      longitude: number
      trig: boolean
      country: string
    }>(
      `SELECT name, elevation, latitude, longitude, trig, country FROM fells WHERE id = ?`,
      [fellId],
    ),

    db.getAllAsync<{
      id: number
      bag_date: number
      activity_name: string | null
      activity_id: number | null
      sport: string | null
      excluded: number
    }>(
      `SELECT
         b.id,
         MAX(b.bag_date) AS bag_date,
         a.name AS activity_name,
         a.id AS activity_id,
         a.sport,
         CASE
           WHEN b.activity_id IS NOT NULL
            AND COALESCE(a.sport, 'run') IN (SELECT sport FROM exclude_sports)
           THEN 1
           ELSE 0
         END AS excluded
       FROM bags b
       LEFT JOIN activities a ON b.activity_id = a.id
       WHERE b.fell_id = ?
       GROUP BY a.id, CASE WHEN a.id IS NULL THEN b.id END
       ORDER BY excluded, bag_date DESC`,
      [fellId],
    ),

    db.getAllAsync<{ name: string; description: string }>(
      `SELECT c.name, c.description
     FROM classifications c
     INNER JOIN fell_classifications fc ON c.id = fc.classification_id
     WHERE fc.fell_id = ?`,
      [fellId],
    ),

    db.getAllAsync<{
      waypoint: string
      category_code: string
      condition: string
      approximate_elevation: boolean
    }>(
      `SELECT waypoint, category_code, condition, approximate_elevation FROM trigs WHERE fell_id = ?`,
      [fellId],
    ),
  ])

  if (!fell) {
    throw new Error(`Fell with id ${fellId} not found`)
  }

  return {
    name: fell.name,
    elevation: fell.elevation,
    latitude: fell.latitude,
    longitude: fell.longitude,
    trig: fell.trig,
    country: fell.country,
    bags: bagRows.map((row) => ({
      id: row.id,
      date: row.bag_date,
      activityName: row.activity_name,
      activityId: row.activity_id,
      sport: row.sport,
      excluded: row.excluded === 1,
    })),
    classifications: classificationRows.map((row) => ({
      name: row.name,
      description: row.description,
    })),
    trigs: trigRows.map((row) => ({
      waypoint: row.waypoint,
      category:
        Category[row.category_code as keyof typeof Category] ??
        Category.UNKNOWN,
      condition:
        Condition[row.condition as keyof typeof Condition] ?? Condition.U,
      approximateElevation: row.approximate_elevation,
    })),
  }
}
