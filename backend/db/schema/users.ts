import {
  integer,
  pgTable,
  text,
  timestamp,
  boolean,
  pgView,
} from "drizzle-orm/pg-core"
import { eq } from "drizzle-orm"
import { db } from ".."

export const users = pgTable("users", {
  id: integer().notNull().primaryKey(),
  clerk_id: text().notNull().unique(),
  first_name: text().default(""),
  last_name: text().default(""),
  profile_picture: text().default(""),

  created_at: timestamp().notNull().defaultNow(),
  updated_at: timestamp().notNull().defaultNow(),

  last_full_refresh: timestamp().notNull().defaultNow(),

  active: boolean().default(true),
})

export type User = typeof users.$inferSelect
export type NewUser = typeof users.$inferInsert

export const activeUsers = pgView("active_users").as(
  db.select().from(users).where(eq(users.active, true)),
)

export const inactiveUsers = pgView("inactive_users").as(
  db.select().from(users).where(eq(users.active, false)),
)
