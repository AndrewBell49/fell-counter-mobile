import { FellFromSearch } from "@/services/strava/search"
import { DB_TYPE, SEARCH_LIMIT } from "../constants"
import { Fell } from "../schema"
import { requireDb } from "../setup"

export async function getFellsByIds(
  db: DB_TYPE,
  fellIds: number[],
): Promise<Fell[]> {
  requireDb(db)

  const rows = await db.getAllAsync<Fell>(
    "SELECT * FROM fells WHERE id IN (?)",
    [fellIds.join(",")],
  )

  return rows
}

export async function getFellById(
  db: DB_TYPE,
  fellId: number,
): Promise<Fell | null> {
  requireDb(db)

  const row = await db.getFirstAsync<Fell>("SELECT * FROM fells WHERE id = ?", [
    fellId,
  ])

  return row
}

export async function searchFells(
  db: DB_TYPE,
  search: string,
): Promise<FellFromSearch[]> {
  requireDb(db)

  const rows = await db.getAllAsync<FellFromSearch>(
    `SELECT id, name, country, elevation, latitude, longitude
     FROM fells
     WHERE name LIKE ?
     ORDER BY CASE WHEN name LIKE ? THEN 0 ELSE 1 END,
     name
     LIMIT ?`,
    [`%${search}%`, `${search}%`, SEARCH_LIMIT],
  )

  return rows
}
