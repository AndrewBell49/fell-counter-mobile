import { and, gte, gt, lt } from "drizzle-orm"
import { db } from "../.."
import { ROW_RETURN_LIMIT } from "../../../lib/constants"
import {
  classifications,
  isActiveClassification,
  isInactiveClassification,
} from "../../schema/classifications"

export async function getAllActiveClassifications(
  page: number | undefined,
  startDate: Date,
  endDate: Date,
) {
  return await db
    .selectDistinct({
      id: classifications.id,
      name: classifications.name,
      description: classifications.description,
    })
    .from(classifications)
    .where(
      and(
        isActiveClassification,
        gte(classifications.updated_at, startDate),
        lt(classifications.updated_at, endDate),
        page !== undefined ? gt(classifications.id, page) : undefined,
      ),
    )
    .orderBy(classifications.id)
    .limit(ROW_RETURN_LIMIT)
}

export async function getAllInactiveClassificationIds(
  page: number | undefined,
  startDate: Date,
  endDate: Date,
) {
  return await db
    .selectDistinct({
      id: classifications.id,
    })
    .from(classifications)
    .where(
      and(
        isInactiveClassification,
        gte(classifications.updated_at, startDate),
        lt(classifications.updated_at, endDate),
        page !== undefined ? gt(classifications.id, page) : undefined,
      ),
    )
    .orderBy(classifications.id)
    .limit(ROW_RETURN_LIMIT)
}
