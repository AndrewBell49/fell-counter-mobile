import { Request, Response } from "express"
import { getBagDelta } from "../../../db/operations/bags/selectBag"
import { getIntParam, getNullOrDateParam } from "../params"
import { ROW_RETURN_LIMIT } from "../../../lib/constants"

export async function getBagData(req: Request, res: Response) {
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

  const rows = await getBagDelta(
    res.locals.user.id,
    page,
    lastUpdated,
    currentDate,
  )

  const items = []
  const removedItems: number[] = []

  for (const row of rows) {
    if (row.is_active) {
      items.push({
        id: row.id,
        activity_id: row.activity_id,
        bag_date: row.bag_date?.getTime() ?? null,
        fell_id: row.fell_id,
        manual: row.manual,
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
