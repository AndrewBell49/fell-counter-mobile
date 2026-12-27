import { IActivityListItem } from "../../types"
import { DB_TYPE, DEFAULT_INCLUDE_TRIG } from "../constants"
import { requireDb } from "../setup"

export async function getRecentActivity(
  db: DB_TYPE,
): Promise<IActivityListItem | null> {
  requireDb(db)

  const query = `
    SELECT
      a.id,
      a.name AS title,
      COALESCE(a.distance, 0) AS distance,
      COALESCE(a.elapsed_time, 0) AS elapsedTime,
      COALESCE(a.moving_time, 0) AS movingTime,
      COALESCE(a.elevation, 0) AS elevationGain,
      COALESCE(a.sport, 'run') AS sport,
      a.start_date AS startDate,
      COUNT(b.id) AS fellsCount,
      a.summary_polyline AS summaryPolyline
    FROM activities a
    INNER JOIN bags b
      ON a.id = b.activity_id
    LEFT JOIN fells f
      ON b.fell_id = f.id
    WHERE COALESCE(a.sport, 'run') NOT IN (SELECT sport FROM exclude_sports)
      AND (
        f.trig = 0
        OR COALESCE(
          (SELECT value FROM settings WHERE key = 'include_trigs'),
          ?
        ) = '1'
      )
    GROUP BY a.id
    ORDER BY a.start_date DESC
    LIMIT 1
  `

  return db.getFirstAsync<IActivityListItem>(query, [DEFAULT_INCLUDE_TRIG])
}
