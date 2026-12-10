import { and, gte, gt, lt } from "drizzle-orm"
import { db } from "../.."
import { ROW_RETURN_LIMIT } from "../../../lib/constants"
import {
  fellClassifications,
  isActiveFellClassification,
  isInactiveFellClassification,
} from "../../schema/fellClassifications"

export async function getAllActiveFellClassifications(
  page: number | undefined,
  startDate: Date,
  endDate: Date,
) {
  return await db
    .selectDistinct({
      fell_id: fellClassifications.fell_id,
      classification_id: fellClassifications.classification_id,
    })
    .from(fellClassifications)
    .where(
      and(
        isActiveFellClassification,
        gte(fellClassifications.updated_at, startDate),
        lt(fellClassifications.updated_at, endDate),
        page !== undefined ? gt(fellClassifications.fell_id, page) : undefined,
      ),
    )
    .orderBy(fellClassifications.fell_id, fellClassifications.classification_id)
    .limit(ROW_RETURN_LIMIT)
}

export async function getAllInactiveFellClassifications(
  page: number | undefined,
  startDate: Date,
  endDate: Date,
) {
  return await db
    .selectDistinct({
      fell_id: fellClassifications.fell_id,
      classification_id: fellClassifications.classification_id,
    })
    .from(fellClassifications)
    .where(
      and(
        isInactiveFellClassification,
        gte(fellClassifications.updated_at, startDate),
        lt(fellClassifications.updated_at, endDate),
        page !== undefined ? gt(fellClassifications.fell_id, page) : undefined,
      ),
    )
    .orderBy(fellClassifications.fell_id, fellClassifications.classification_id)
    .limit(ROW_RETURN_LIMIT)
}
