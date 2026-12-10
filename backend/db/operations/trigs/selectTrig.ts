import { and, eq, gte, gt, inArray, lt, or } from "drizzle-orm"
import { db } from "../.."
import { ROW_RETURN_LIMIT } from "../../../lib/constants"
import { bags, isActiveBag } from "../../schema/bags"
import {
  fellClassifications,
  isActiveFellClassification,
} from "../../schema/fellClassifications"
import { trigs } from "../../schema/trigs"
import { hasAllowedFell } from "../fells/filterFells"

export async function getAllUserTrigs(
  userId: number,
  page: number | undefined,
  startDate: Date,
  endDate: Date,
) {
  // Keep trig data within the same fell scope as the fell-data endpoint. This
  // guarantees the mobile client receives the referenced fell in the same delta.
  const classifiedFellsSubquery = db
    .selectDistinct({ fell_id: fellClassifications.fell_id })
    .from(fellClassifications)
    .where(isActiveFellClassification)

  const baggedFellsSubquery = db
    .selectDistinct({ fell_id: bags.fell_id })
    .from(bags)
    .where(and(isActiveBag, eq(bags.user_id, userId)))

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

  return await db
    .select({
      fell_id: trigs.fell_id,
      trigpointing_id: trigs.trigpointing_id,
      waypoint: trigs.waypoint,
      category_code: trigs.category_code,
      condition: trigs.condition,
      county: trigs.county,
      town: trigs.town,
      approximate_elevation: trigs.approximate_elevation,
    })
    .from(trigs)
    .where(
      and(
        eq(trigs.category_code, "PILLAR"),
        hasAllowedFell(trigs.fell_id),
        or(
          inArray(trigs.fell_id, classifiedFellsSubquery),
          inArray(trigs.fell_id, baggedFellsSubquery),
        ),
        or(
          and(gte(trigs.updated_at, startDate), lt(trigs.updated_at, endDate)),
          inArray(trigs.fell_id, newlyBaggedSubquery),
          inArray(trigs.fell_id, newlyClassifiedSubquery),
        ),
        page !== undefined ? gt(trigs.fell_id, page) : undefined,
      ),
    )
    .orderBy(trigs.fell_id)
    .limit(ROW_RETURN_LIMIT)
}
