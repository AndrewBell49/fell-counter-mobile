import {
  bigint,
  integer,
  pgTable,
  timestamp,
  boolean,
  uniqueIndex,
} from "drizzle-orm/pg-core"
import { eq } from "drizzle-orm"
import { fells } from "./fells"
import { users } from "./users"
import { activities } from "./activities"

export const bags = pgTable(
  "bags",
  {
    id: integer().notNull().primaryKey().generatedAlwaysAsIdentity(),
    fell_id: integer()
      .notNull()
      .references(() => fells.id),
    user_id: integer()
      .notNull()
      .references(() => users.id),
    activity_id: bigint({ mode: "number" }).references(() => activities.id),
    bag_sequence: integer().notNull(),
    bag_date: timestamp().notNull(),
    manual: boolean().notNull().default(false),
    updated_at: timestamp().notNull().defaultNow(),
    active: boolean().notNull().default(true),
  },
  (table) => [
    uniqueIndex("bags_fell_user_activity_sequence_unique").on(
      table.fell_id,
      table.user_id,
      table.activity_id,
      table.bag_sequence,
    ),
  ],
)

export type Bag = typeof bags.$inferSelect
export type NewBag = typeof bags.$inferInsert

export const isActiveBag = eq(bags.active, true)
export const isInactiveBag = eq(bags.active, false)
