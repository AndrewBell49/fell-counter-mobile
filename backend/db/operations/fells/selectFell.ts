import { db } from "../.."
import {
  between,
  and,
  eq,
  inArray,
  gte,
  gt,
  lt,
  or,
  ilike,
  sql,
} from "drizzle-orm"
import { ROW_RETURN_LIMIT } from "../../../lib/constants"
import { Fell, fells, isActiveFell, isInactiveFell } from "../../schema/fells"
import { bags, isActiveBag } from "../../schema/bags"
import {
  fellClassifications,
  isActiveFellClassification,
} from "../../schema/fellClassifications"
import { isAllowedFell } from "./filterFells"

interface getFellsInRangeParams {
  minLatitude: number
  maxLatitude: number
  minLongitude: number
  maxLongitude: number
}

export async function getFellsInRange({
  minLatitude,
  maxLatitude,
  minLongitude,
  maxLongitude,
}: getFellsInRangeParams): Promise<Fell[]> {
  const result = await db
    .select()
    .from(fells)
    .where(
      and(
        isActiveFell,
        between(fells.latitude, minLatitude, maxLatitude),
        between(fells.longitude, minLongitude, maxLongitude),
      ),
    )

  return result
}

export async function getFellFromId(fellId: number): Promise<Fell | null> {
  const result = await db
    .select()
    .from(fells)
    .where(and(isActiveFell, eq(fells.id, fellId)))
    .limit(1)

  if (result.length == 0) {
    console.error(`No fell found with id: ${fellId}`)
    return null
  }

  return result[0]
}

export async function getAllActiveUserFells(
  userId: number,
  page: number | undefined,
  startDate: Date,
  endDate: Date,
) {
  // Every fell that has a classification — public reference data, same for all users
  const classifiedFellsSubquery = db
    .selectDistinct({ fell_id: fellClassifications.fell_id })
    .from(fellClassifications)
    .where(isActiveFellClassification)

  // Fells this user has ever bagged
  const baggedFellsSubquery = db
    .selectDistinct({ fell_id: bags.fell_id })
    .from(bags)
    .where(and(isActiveBag, eq(bags.user_id, userId)))

  // Fells newly bagged since last sync
  const newlyBaggedSubquery = db
    .selectDistinct({ fell_id: bags.fell_id })
    .from(bags)
    .where(
      and(
        isActiveBag,
        eq(bags.user_id, userId),
        gte(bags.updated_at, startDate),
        lt(bags.updated_at, endDate),
      ),
    )

  // Fells newly classified since last sync (just added to a named list)
  const newlyClassifiedSubquery = db
    .selectDistinct({ fell_id: fellClassifications.fell_id })
    .from(fellClassifications)
    .where(
      and(
        isActiveFellClassification,
        gte(fellClassifications.updated_at, startDate),
        lt(fellClassifications.updated_at, endDate),
      ),
    )

  const result = await db
    .select({
      id: fells.id,
      name: fells.name,
      elevation: fells.elevation,
      latitude: fells.latitude,
      longitude: fells.longitude,
      country: fells.country,
      trig: fells.trig,
      trig_attached: fells.trig_attached,
    })
    .from(fells)
    .where(
      and(
        isActiveFell,
        // In scope: either classified (public) or bagged by this user
        or(
          inArray(fells.id, classifiedFellsSubquery),
          inArray(fells.id, baggedFellsSubquery),
        ),
        // Delta: something about this fell actually changed/became relevant
        or(
          and(gte(fells.updated_at, startDate), lt(fells.updated_at, endDate)),
          inArray(fells.id, newlyBaggedSubquery),
          inArray(fells.id, newlyClassifiedSubquery),
        ),
        // If it is a trig, it must be a Pillar
        isAllowedFell,
        page !== undefined ? gt(fells.id, page) : undefined,
      ),
    )
    .orderBy(fells.id)
    .limit(ROW_RETURN_LIMIT)

  return result
}

// get inactive fells that are either classified or bagged by this user
export async function getAllInactiveUserFellIds(
  userId: number,
  page: number | undefined,
  startDate: Date,
  endDate: Date,
) {
  const classifiedFellsSubquery = db
    .selectDistinct({ fell_id: fellClassifications.fell_id })
    .from(fellClassifications)
    .where(isActiveFellClassification)

  const baggedFellsSubquery = db
    .selectDistinct({ fell_id: bags.fell_id })
    .from(bags)
    .where(and(isActiveBag, eq(bags.user_id, userId)))

  const result = await db
    .select({
      id: fells.id,
    })
    .from(fells)
    .where(
      and(
        isInactiveFell,
        or(
          inArray(fells.id, classifiedFellsSubquery),
          inArray(fells.id, baggedFellsSubquery),
        ),
        gte(fells.updated_at, startDate),
        lt(fells.updated_at, endDate),
        page !== undefined ? gt(fells.id, page) : undefined,
      ),
    )
    .orderBy(fells.id)
    .limit(ROW_RETURN_LIMIT)

  return result
}

export async function getFellsFromSearch(search: string, limit: number) {
  const escaped = search.replace(/[\\%_]/g, "\\$&")
  const results = await db
    .select({
      id: fells.id,
      name: fells.name,
      country: fells.country,
      elevation: fells.elevation,
      latitude: fells.latitude,
      longitude: fells.longitude,
    })
    .from(fells)
    .where(and(isActiveFell, ilike(fells.name, `%${escaped}%`)))
    .orderBy(
      sql`CASE WHEN ${ilike(fells.name, `${escaped}%`)} THEN 0 ELSE 1 END`,
      fells.name,
    )
    .limit(limit)

  return results
}
