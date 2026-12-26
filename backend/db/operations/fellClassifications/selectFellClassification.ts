import { and, eq, gte, gt, lt, or } from "drizzle-orm"
import { db } from "../.."
import { ROW_RETURN_LIMIT } from "../../../lib/constants"
import {
  fellClassifications,
  isActiveFellClassification,
  isInactiveFellClassification,
} from "../../schema/fellClassifications"

export async function getFellClassificationDelta(
  cursorFellId: number | undefined,
  cursorClassificationId: number | undefined,
  startDate: Date,
  endDate: Date,
) {
  const afterCursor =
    cursorFellId !== undefined && cursorClassificationId !== undefined
      ? or(
          gt(fellClassifications.fell_id, cursorFellId),
          and(
            eq(fellClassifications.fell_id, cursorFellId),
            gt(fellClassifications.classification_id, cursorClassificationId),
          ),
        )
      : undefined

  return await db
    .select({
      fell_id: fellClassifications.fell_id,
      classification_id: fellClassifications.classification_id,
      is_active: isActiveFellClassification,
    })
    .from(fellClassifications)
    .where(
      and(
        gte(fellClassifications.updated_at, startDate),
        lt(fellClassifications.updated_at, endDate),
        afterCursor,
        or(isActiveFellClassification, isInactiveFellClassification),
      ),
    )
    .orderBy(fellClassifications.fell_id, fellClassifications.classification_id)
    .limit(ROW_RETURN_LIMIT)
}
