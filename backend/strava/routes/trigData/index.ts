import { Request, Response } from "express"
import { getIntParam, getNullOrDateParam } from "../params"
import { ROW_RETURN_LIMIT } from "../../../lib/constants"
import { getAllUserTrigs } from "../../../db/operations/trigs/selectTrig"

export async function getTrigData(req: Request, res: Response) {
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

  const trigs = await getAllUserTrigs(
    res.locals.user.id,
    page,
    lastUpdated,
    currentDate,
  )

  const finished = trigs.length < ROW_RETURN_LIMIT
  const nextCursor =
    finished || trigs.length === 0
      ? null
      : Math.max(...trigs.map((trig) => trig.fell_id), page ?? 0)

  return res.json({
    items: trigs,
    // Trigs are immutable reference data at present, so there is no inactive
    // counterpart to return here. Keeping the standard response shape lets the
    // client add deletion support without an endpoint change later.
    removed_items: [],
    finished,
    nextCursor,
    nextUpdate: currentDate,
  })
}
