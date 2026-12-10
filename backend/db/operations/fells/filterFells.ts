import { and, eq, exists, not, or, SQL } from "drizzle-orm"
import { AnyColumn } from "drizzle-orm"
import { db } from "../.."
import { fells, isActiveFell } from "../../schema/fells"
import { trigs } from "../../schema/trigs"

export const isAllowedFell = and(
  isActiveFell,
  or(
    not(fells.trig),
    exists(
      db
        .select()
        .from(trigs)
        .where(
          and(eq(trigs.fell_id, fells.id), eq(trigs.category_code, "PILLAR")),
        ),
    ),
  ),
)

export function hasAllowedFell(fellIdColumn: AnyColumn): SQL {
  return exists(
    db
      .select()
      .from(fells)
      .where(and(eq(fells.id, fellIdColumn), isAllowedFell)),
  )
}
