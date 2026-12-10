import { integer, pgTable, text, timestamp, boolean } from "drizzle-orm/pg-core"
import { eq } from "drizzle-orm"

export const classifications = pgTable("classifications", {
  id: integer().notNull().primaryKey(),
  name: text().notNull(),
  description: text().notNull(),
  updated_at: timestamp().notNull().defaultNow(),
  active: boolean().notNull().default(true),
})

export type Classification = typeof classifications.$inferSelect
export type NewClassification = typeof classifications.$inferInsert

export const isActiveClassification = eq(classifications.active, true)
export const isInactiveClassification = eq(classifications.active, false)
