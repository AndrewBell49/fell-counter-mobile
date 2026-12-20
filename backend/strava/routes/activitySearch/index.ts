import { Request, Response } from "express"
import { getActivityFromSearch } from "../../../db/operations/activities/selectActivity"

const SEARCH_LIMIT = 50

export async function getActivitySearch(req: Request, res: Response) {
  const search = req.query.search
  if (!search) {
    return res.json({
      activities: [],
    })
  }

  const activities = await getActivityFromSearch(
    search.toString(),
    SEARCH_LIMIT,
  )
  return res.json({
    activities: activities.map((activity) => {
      return { ...activity, date: activity.date.getTime() }
    }),
  })
}
