import { Request, Response } from "express"
import { getFellsFromSearch } from "../../../db/operations/fells/selectFell"

const SEARCH_LIMIT = 50

export async function getFellSearch(req: Request, res: Response) {
  const search = req.query.search
  if (!search) {
    return res.json({
      fells: [],
    })
  }

  const fells = await getFellsFromSearch(search.toString(), SEARCH_LIMIT)
  return res.json({
    fells: fells,
  })
}
