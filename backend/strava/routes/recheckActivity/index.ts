import { Request, Response } from "express"
import { User } from "../../../db/schema/users"
import { getError } from "../../../lib/errors/errorMessage"

import { getIntParam } from "../params"
import { checkActivityFromUser } from "../../../db/operations/activities/selectActivity"
import { getActivityDetailsFull } from "../updateActivities/activityInfo"
import { getAccessTokenFromUser } from "../../identity/tokens"
import { saveBagsFromActivity } from "../updateActivities/activityBags"
import { updateActivity } from "../../../db/operations/activities/updateActivity"

function getUpstreamStatus(err: unknown): number | undefined {
  return (
    (err as { status?: number; statusCode?: number })?.status ??
    (err as { statusCode?: number })?.statusCode ??
    (err as { response?: { status?: number } })?.response?.status
  )
}

export async function handleRecheckActivity(req: Request, res: Response) {
  const user: User = res.locals.user

  const activityId = getIntParam(req, res, "activityId")
  if (activityId === null) return

  try {
    const ownsActivity = await checkActivityFromUser(activityId, user.id)
    if (!ownsActivity) {
      res.status(404).json({ error: "Activity not found for your account." })
      return
    }

    const accessToken = await getAccessTokenFromUser(user)
    const activityDetails = await getActivityDetailsFull(
      accessToken,
      activityId,
    )
    await updateActivity(activityId, activityDetails)

    await saveBagsFromActivity(
      user,
      activityId,
      activityDetails.start_date,
      true,
    )

    res.status(200).json({ success: true })
  } catch (err) {
    const message = getError(err).message
    const lower = message.toLowerCase()
    const status = getUpstreamStatus(err)

    console.error(
      `Failed to recheck activity ${activityId} for ${user.clerk_id}:`,
      message,
    )

    if (
      status === 429 ||
      lower.includes("rate limit") ||
      lower.includes("429")
    ) {
      res.status(429).json({
        error:
          "Strava rate limit reached. Please wait a few minutes and try again.",
      })
      return
    }

    if (
      status === 401 ||
      status === 403 ||
      lower.includes("unauthorized") ||
      lower.includes("invalid token") ||
      lower.includes("revoked")
    ) {
      // 502 instead of 401 so the client doesn't treat a Strava issue as an expired Clerk session
      res.status(502).json({
        error:
          "Your Strava connection needs to be refreshed before rechecking this activity.",
      })
      return
    }

    if (status === 404 || lower.includes("not found")) {
      res.status(404).json({
        error:
          "This activity could not be found on Strava. It may have been deleted.",
      })
      return
    }

    res.status(502).json({
      error:
        "Could not recheck this activity with Strava right now. Please try again later.",
    })
  }
}
