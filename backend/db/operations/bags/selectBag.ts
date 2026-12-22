import { eq, and, gte, gt, lt } from "drizzle-orm"
import { db } from "../.."
import { ROW_RETURN_LIMIT } from "../../../lib/constants"
import { bags, isActiveBag, isInactiveBag } from "../../schema/bags"
import { hasAllowedFell } from "../fells/filterFells"

export async function getAllActiveBags(
  userId: number,
  page: number | undefined,
  startDate: Date,
  endDate: Date,
) {
  return await db
    .select({
      id: bags.id,
      activity_id: bags.activity_id,
      bag_date: bags.bag_date,
      fell_id: bags.fell_id,
      manual: bags.manual,
    })
    .from(bags)
    .where(
      and(
        isActiveBag,
        eq(bags.user_id, userId),
        gte(bags.updated_at, startDate),
        lt(bags.updated_at, endDate),
        hasAllowedFell(bags.fell_id),
        page !== undefined ? gt(bags.id, page) : undefined,
      ),
    )
    .orderBy(bags.id)
    .limit(ROW_RETURN_LIMIT)
}

export async function getAllInactiveBagIds(
  userId: number,
  page: number | undefined,
  startDate: Date,
  endDate: Date,
) {
  return await db
    .select({
      id: bags.id,
    })
    .from(bags)
    .where(
      and(
        isInactiveBag,
        eq(bags.user_id, userId),
        gte(bags.updated_at, startDate),
        lt(bags.updated_at, endDate),
        page !== undefined ? gt(bags.id, page) : undefined,
      ),
    )
    .orderBy(bags.id)
    .limit(ROW_RETURN_LIMIT)
}

export async function getActiveBagsForActivity(activityId: number) {
  return await db
    .select()
    .from(bags)
    .where(and(isActiveBag, eq(bags.activity_id, activityId)))
}
