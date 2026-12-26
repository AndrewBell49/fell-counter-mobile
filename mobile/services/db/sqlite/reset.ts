import { deleteItem } from "@/services/storage/storage"
import * as SQLite from "expo-sqlite"
import { setupDatabase } from "./setup"

export async function dropTablesAndSetup(db: SQLite.SQLiteDatabase) {
  await db.execAsync(`
    DROP TABLE IF EXISTS pending_sync;
    DROP TABLE IF EXISTS trigs;
    DROP TABLE IF EXISTS fell_classifications;
    DROP TABLE IF EXISTS bags;
    DROP TABLE IF EXISTS classifications;
    DROP TABLE IF EXISTS activities;
    DROP TABLE IF EXISTS fells;
  `)

  await deleteItem("lastUpdated")
  await setupDatabase(db)
}
