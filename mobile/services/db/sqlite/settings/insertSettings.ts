import { DB_TYPE } from "../constants"
import { requireDb } from "../setup"

export async function insertSettings(db: DB_TYPE, key: string, value: string) {
  requireDb(db)
  await db.runAsync(
    `INSERT INTO settings (key, value)
     VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = ?`,
    [key, value, value],
  )
}
