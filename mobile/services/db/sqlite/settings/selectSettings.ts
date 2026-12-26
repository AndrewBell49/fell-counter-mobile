import { DB_TYPE } from "../constants"
import { requireDb } from "../setup"

export async function selectSettings(db: DB_TYPE, key: string) {
  requireDb(db)
  const row = await db.getFirstAsync<{ value: string }>(
    `SELECT value
     FROM settings
     WHERE key = ?`,
    [key],
  )
  return row?.value || null
}
