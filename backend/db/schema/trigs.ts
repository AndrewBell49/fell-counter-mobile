import { boolean, integer, pgTable, text, timestamp } from "drizzle-orm/pg-core"
import { fells } from "./fells"

export const trigs = pgTable("trigs", {
  fell_id: integer()
    .notNull()
    .references(() => fells.id),
  trigpointing_id: integer().notNull().primaryKey(),
  waypoint: text(),
  category_code: text().notNull(),
  condition: text().notNull(),
  county: text(),
  town: text(),
  approximate_elevation: boolean().notNull(),
  updated_at: timestamp().notNull().defaultNow(),
})

export type Trig = typeof trigs.$inferSelect
export type NewTrig = typeof trigs.$inferInsert
