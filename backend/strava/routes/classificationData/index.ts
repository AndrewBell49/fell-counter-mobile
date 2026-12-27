import { Request, Response } from "express"
import { getIntParam, getNullOrDateParam } from "../params"
import { ROW_RETURN_LIMIT } from "../../../lib/constants"
import { getClassificationDelta } from "../../../db/operations/classifications/selectClassification"

export async function getClassificationData(req: Request, res: Response) {
  const page = getIntParam(req, res, "page")
  if (page === null) return

  let lastUpdated = getNullOrDateParam(req, res, "lastUpdated")
  if (lastUpdated === null && req.query.lastUpdated) return

  const currentDate = getNullOrDateParam(req, res, "currentDate")
  if (currentDate === null)
    return res.status(400).json({ error: "currentDate is required" })

  lastUpdated = lastUpdated ?? new Date(0)
  if (currentDate <= lastUpdated)
    return res
      .status(400)
      .json({ error: "currentDate must be after lastUpdated" })

  const rows = await getClassificationDelta(page, lastUpdated, currentDate)

  const items = []
  const removedItems: number[] = []

  for (const row of rows) {
    if (row.is_active) {
      items.push({
        id: row.id,
        name: row.name,
        description: row.description,
      })
    } else {
      removedItems.push(row.id)
    }
  }

  const finished = rows.length < ROW_RETURN_LIMIT
  const nextCursor =
    finished || rows.length === 0 ? null : rows[rows.length - 1].id

  return res.json({
    items,
    removed_items: removedItems,
    finished,
    nextCursor,
    nextUpdate: currentDate,
  })
}
