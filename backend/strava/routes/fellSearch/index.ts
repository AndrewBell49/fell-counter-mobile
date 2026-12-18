import { Request, Response } from "express"
import { getFellIdsFromSearch } from "../../../db/operations/fells/selectFell"

const SEARCH_LIMIT = 100

export async function getFellSearch(req: Request, res: Response) {
  const search = req.query.search
  if (!search) {
    return res.json({
      fell_ids: [],
    })
  }

  return res.json({
    fell_ids: getFellIdsFromSearch(search.toString(), SEARCH_LIMIT),
  })
}
