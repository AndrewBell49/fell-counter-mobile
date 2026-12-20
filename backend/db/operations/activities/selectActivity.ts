import { db } from "../.."
import {
  eq,
  min,
  max,
  and,
  isNull,
  gte,
  gt,
  lt,
  or,
  lte,
  sql,
  ilike,
  desc,
} from "drizzle-orm"
import {
  activities,
  Activity,
  isActiveActivity,
  isInactiveActivity,
} from "../../schema/activities"
import { ROW_RETURN_LIMIT } from "../../../lib/constants"

interface GetMinMaxActivityDateParams {
  maxDate: Date
  minDate: Date
}

export async function getMinMaxActivityDate(
  userId: number,
): Promise<GetMinMaxActivityDateParams> {
  const result = await db
    .select({
      minDate: min(activities.start_date),
      maxDate: max(activities.start_date),
    })
    .from(activities)
    .where(and(isActiveActivity, eq(activities.user_id, userId)))

  // default to the most extreme, if no activities found
  if (result.length == 0) {
    return { minDate: new Date(), maxDate: new Date(0) }
  }

  return {
    minDate: result[0].minDate || new Date(),
    maxDate: result[0].maxDate || new Date(0),
  }
}

export async function getAllActiveActivities(
  userId: number,
  page: number | undefined,
  startDate: Date,
  endDate: Date,
) {
  return await db
    .select({
      id: activities.id,
      name: activities.name,
      description: activities.description,
      distance: activities.distance,
      elapsed_time: activities.elapsed_time,
      elevation: activities.elevation,
      sport: activities.sport,
      moving_time: activities.moving_time,
      start_date: activities.start_date,
      average_speed: activities.average_speed,
      max_speed: activities.max_speed,
      summary_polyline: activities.summary_polyline,
    })
    .from(activities)
    .where(
      and(
        isActiveActivity,
        eq(activities.user_id, userId),
        gte(activities.updated_at, startDate),
        lt(activities.updated_at, endDate),
        page !== undefined ? gt(activities.id, page) : undefined,
      ),
    )
    .orderBy(activities.id)
    .limit(ROW_RETURN_LIMIT)
}

export async function getAllInactiveActivityIds(
  userId: number,
  page: number | undefined,
  startDate: Date,
  endDate: Date,
) {
  const result = await db
    .select({
      id: activities.id,
    })
    .from(activities)
    .where(
      and(
        isInactiveActivity,
        eq(activities.user_id, userId),
        gte(activities.updated_at, startDate),
        lt(activities.updated_at, endDate),
        page !== undefined ? gt(activities.id, page) : undefined,
      ),
    )
    .orderBy(activities.id)
    .limit(ROW_RETURN_LIMIT)

  return result
}

export async function getAllUncheckedActivities(
  userId: number,
): Promise<Activity[]> {
  const result = await db
    .select()
    .from(activities)
    .where(
      and(
        isActiveActivity,
        eq(activities.user_id, userId),
        isNull(activities.checked_date),
      ),
    )

  return result
}

export async function getAllRecheckableActivities(
  userId: number,
): Promise<Activity[]> {
  const result = await db
    .select()
    .from(activities)
    .where(
      and(
        isActiveActivity,
        eq(activities.user_id, userId),
        eq(activities.recheck_details, true),
      ),
    )

  return result
}

export async function getAllActivityIdsForUpdate(
  userId: number,
): Promise<number[]> {
  const result = await db
    .select({
      id: activities.id,
    })
    .from(activities)
    .where(
      and(
        isActiveActivity,
        eq(activities.user_id, userId),
        or(
          eq(activities.extra_data_got, false),
          and(
            eq(activities.recheck_details, true),
            or(
              isNull(activities.checked_date),
              lte(activities.checked_date, sql`NOW() - INTERVAL '4 hour'`),
            ),
          ),
        ),
      ),
    )

  return result.map((result) => result.id)
}

export async function getActivityFromSearch(search: string, limit: number) {
  const escaped = search.replace(/[\\%_]/g, "\\$&")
  const results = await db
    .select({
      id: activities.id,
      name: activities.name,
      date: activities.start_date,
    })
    .from(activities)
    .where(
      and(
        isActiveActivity,
        or(
          ilike(activities.name, `%${escaped}%`),
          ilike(activities.description, `%${escaped}%`),
        ),
      ),
    )
    .orderBy(
      sql`CASE WHEN ${ilike(activities.name, `${escaped}%`)} THEN 0 ELSE 1 END`,
      sql`CASE WHEN ${ilike(activities.description, `${escaped}%`)} THEN 0 ELSE 1 END`,
      desc(activities.start_date),
      activities.name,
    )
    .limit(limit)

  return results
}
