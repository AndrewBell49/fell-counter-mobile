import type * as SQLite from "expo-sqlite"

export const DB_NAME = "fells.db"
export type DB_TYPE = null | SQLite.SQLiteDatabase

export const SQLITE_MAX_VARIABLES = 999

export const SEARCH_LIMIT = 50

export const DEFAULT_INCLUDE_TRIG = "1"
export const DEFAULT_DARK_THEME = "1"
