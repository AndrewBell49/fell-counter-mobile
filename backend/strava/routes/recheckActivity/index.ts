import { Request, Response } from "express"
import { User } from "../../../db/schema/users"

import { getIntParam } from "../params"
import { checkActivityFromUser } from "../../../db/operations/activities/selectActivity"
import { getActivityDetailsFull } from "../updateActivities/activityInfo"
import { getAccessTokenFromUser } from "../../identity/tokens"
import { saveBagsFromActivity } from "../updateActivities/activityBags"
import { updateActivity } from "../../../db/operations/activities/updateActivity"

export async function handleRecheckActivity(req: Request, res: Response) {
  console.log("Rechecking")
  const user: User = res.locals.user

  const activityId = getIntParam(req, res, "activityId")
  if (activityId === null) return

  if (!(await checkActivityFromUser(activityId, user.id))) {
    res
      .status(403)
      .json({ error: "You do not have permission to access this activity." })
    return
  }

  const accessToken = await getAccessTokenFromUser(user)
  const activityDetails = await getActivityDetailsFull(accessToken, activityId)
  await updateActivity(activityId, activityDetails)

  const bagIds = await saveBagsFromActivity(
    user,
    activityId,
    activityDetails.start_date,
    true,
  )
  console.log(bagIds)

  res.status(200).json({ success: true })
}
