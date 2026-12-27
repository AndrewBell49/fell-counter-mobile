import { eq, and, or, gte, gt, lt } from "drizzle-orm"
import { db } from "../.."
import { ROW_RETURN_LIMIT } from "../../../lib/constants"
import { bags, isActiveBag, isInactiveBag } from "../../schema/bags"
import { hasAllowedFell } from "../fells/filterFells"

export async function getBagDelta(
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
      is_active: isActiveBag,
    })
    .from(bags)
    .where(
      and(
        eq(bags.user_id, userId),
        gte(bags.updated_at, startDate),
        lt(bags.updated_at, endDate),
        page !== undefined ? gt(bags.id, page) : undefined,
        or(and(isActiveBag, hasAllowedFell(bags.fell_id)), isInactiveBag),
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
