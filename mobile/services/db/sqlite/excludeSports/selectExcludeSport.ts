import { IGetAllSportsAndExclude } from "../../types"
import { DB_TYPE } from "../constants"
import { requireDb } from "../setup"

export async function selectExcludeSports(db: DB_TYPE) {
  requireDb(db)
  const rows = await db.getAllAsync<string>(`SELECT sport FROM exclude_sports`)
  return rows
}

interface RawSportRow {
  sport: string
  include: number // SQLite returns 0 or 1
}

export async function getAllSportsAndExclude(
  db: DB_TYPE,
): Promise<IGetAllSportsAndExclude[]> {
  requireDb(db)

  const rows = await db.getAllAsync<RawSportRow>(
    `SELECT 
         a.sport AS sport, 
         CASE 
             WHEN e.sport IS NOT NULL THEN 0 
             ELSE 1
         END AS include
     FROM activities a
     LEFT JOIN exclude_sports e
         ON a.sport = e.sport
     GROUP BY a.sport, e.sport
     ORDER BY COUNT(*) DESC`,
  )

  return rows.map((row) => ({
    sport: row.sport,
    include: Boolean(row.include), // or row.include === 1
  }))
}
