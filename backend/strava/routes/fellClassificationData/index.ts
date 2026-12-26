import { Request, Response } from "express"
import { getNullOrDateParam } from "../params"
import { ROW_RETURN_LIMIT } from "../../../lib/constants"
import { getFellClassificationDelta } from "../../../db/operations/fellClassifications/selectFellClassification"

function parseCompositeCursor(
  raw: string | undefined,
): { fellId: number; classificationId: number } | null | undefined {
  if (!raw || raw === "0") return undefined
  const parts = raw.split(":")
  if (parts.length !== 2) return null
  const fellId = Number(parts[0])
  const classificationId = Number(parts[1])
  if (!Number.isInteger(fellId) || !Number.isInteger(classificationId)) {
    return null
  }
  return { fellId, classificationId }
}

export async function getFellClassificationData(req: Request, res: Response) {
  if (Array.isArray(req.params.page)) {
    return res.status(400).json({ error: "Invalid cursor format" })
  }

  const cursor = parseCompositeCursor(req.params.page)
  if (cursor === null)
    return res.status(400).json({ error: "Invalid cursor format" })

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

  const rows = await getFellClassificationDelta(
    cursor?.fellId,
    cursor?.classificationId,
    lastUpdated,
    currentDate,
  )

  const items = []
  const removedItems = []

  for (const row of rows) {
    const entry = {
      fell_id: row.fell_id,
      classification_id: row.classification_id,
    }
    if (row.is_active) {
      items.push(entry)
    } else {
      removedItems.push(entry)
    }
  }

  const finished = rows.length < ROW_RETURN_LIMIT
  const last = rows[rows.length - 1]
  const nextCursor =
    finished || !last ? null : `${last.fell_id}:${last.classification_id}`

  return res.json({
    items,
    removed_items: removedItems,
    finished,
    nextCursor,
    nextUpdate: currentDate,
  })
}
