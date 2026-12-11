import {
  integer,
  pgTable,
  text,
  real,
  timestamp,
  boolean,
  index,
} from "drizzle-orm/pg-core"
import { eq } from "drizzle-orm"

export const fells = pgTable(
  "fells",
  {
    id: integer().notNull().primaryKey(),
    name: text().notNull(),
    elevation: real().notNull(),
    latitude: real().notNull(),
    longitude: real().notNull(),
    country: text().notNull(),
    trig: boolean().notNull(),
    trig_attached: boolean().notNull(),
    updated_at: timestamp().notNull().defaultNow(),
    active: boolean().notNull().default(true),
  },
  (table) => [
    index("fells_active_lat_lon_idx").on(
      table.active,
      table.latitude,
      table.longitude,
    ),
  ],
)

export type Fell = typeof fells.$inferSelect
export type NewFell = typeof fells.$inferInsert

export const isActiveFell = eq(fells.active, true)
export const isInactiveFell = eq(fells.active, false)
