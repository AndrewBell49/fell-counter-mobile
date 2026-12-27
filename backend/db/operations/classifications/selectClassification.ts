import { and, gte, gt, lt, or } from "drizzle-orm"
import { db } from "../.."
import { ROW_RETURN_LIMIT } from "../../../lib/constants"
import {
  classifications,
  isActiveClassification,
  isInactiveClassification,
} from "../../schema/classifications"

export async function getClassificationDelta(
  page: number | undefined,
  startDate: Date,
  endDate: Date,
) {
  return await db
    .select({
      id: classifications.id,
      name: classifications.name,
      description: classifications.description,
      is_active: isActiveClassification,
    })
    .from(classifications)
    .where(
      and(
        gte(classifications.updated_at, startDate),
        lt(classifications.updated_at, endDate),
        page !== undefined ? gt(classifications.id, page) : undefined,
        or(isActiveClassification, isInactiveClassification),
      ),
    )
    .orderBy(classifications.id)
    .limit(ROW_RETURN_LIMIT)
}
