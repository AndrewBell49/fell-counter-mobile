import { integer, pgTable, text, timestamp, boolean } from "drizzle-orm/pg-core"
import { eq } from "drizzle-orm"

const INACTIVE_TIME = 3 * 7 * 24 * 60 * 60 * 1000

export const users = pgTable("users", {
  id: integer().notNull().primaryKey(),
  clerk_id: text().notNull().unique(),
  first_name: text().default(""),
  last_name: text().default(""),
  profile_picture: text().default(""),

  created_at: timestamp().notNull().defaultNow(),
  updated_at: timestamp().notNull().defaultNow(),

  last_full_refresh: timestamp().notNull().defaultNow(),
  last_update_request: timestamp().notNull().defaultNow(),
  data_back_checked: boolean().notNull().default(false),
  first_update: boolean().notNull().default(true),
  is_premium: boolean().notNull().default(false),
  active: boolean().notNull().default(true),
})

export type User = typeof users.$inferSelect
export type NewUser = typeof users.$inferInsert

export const isActiveUser = eq(users.active, true)
export const isInactiveUser = eq(users.active, false)

export function checkIsDormantUser(user: User): boolean {
  return user.last_update_request.getTime() < Date.now() - INACTIVE_TIME
}
