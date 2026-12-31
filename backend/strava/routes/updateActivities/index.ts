import {
  getActivityDetailsFull,
  saveAndGetActivityInfo,
  updateActivityDescription,
} from "./activityInfo"
import { saveBagsFromActivity } from "./activityBags"
import {
  getAllActivityIdsForUpdate,
  getAllUncheckedActivities,
} from "../../../db/operations/activities/selectActivity"
import { getError } from "../../../lib/errors/errorMessage"
import { User } from "../../../db/schema/users"
import {
  activeDescriptionJobs,
  ActiveJob,
  activeJobs,
  JobFailureReason,
} from "../../../lib/jobs/activeJobs"
import { updateUser } from "../../../db/operations/users/updateUser"
import { getAccessTokenFromUser } from "../../identity/tokens"
import { insertActivity } from "../../../db/operations/activities/insertActivity"

const BATCH_DOWNLOAD = 10

function buildFailedJob(err: unknown): ActiveJob {
  const message = getError(err).message
  const lower = message.toLowerCase()
  const status =
    (err as { status?: number; statusCode?: number })?.status ??
    (err as { statusCode?: number })?.statusCode ??
    (err as { response?: { status?: number } })?.response?.status

  let reason: JobFailureReason = "unknown"
  let userMessage = "Couldn't update activities from Strava. Using saved data."

  if (status === 429 || lower.includes("rate limit") || lower.includes("429")) {
    reason = "strava_rate_limit"
    userMessage = "Strava rate limit reached. Using saved data for now."
  } else if (
    status === 401 ||
    status === 403 ||
    lower.includes("unauthorized") ||
    lower.includes("invalid token") ||
    lower.includes("revoked")
  ) {
    reason = "strava_auth"
    userMessage = "Your Strava connection needs to be refreshed."
  }

  return { status: "failed", reason, message: userMessage }
}

function scheduleJobCleanup(clerkId: string, expectedJob: ActiveJob) {
  setTimeout(
    () => {
      if (activeJobs.get(clerkId) === expectedJob) {
        activeJobs.delete(clerkId)
      }
    },
    10 * 60 * 1000,
  )
}

export async function updateActivitiesFull(user: User, dormantUser: boolean) {
  let finalJob: ActiveJob | undefined

  try {
    await updateUser(user.id, {
      last_update_request: new Date(),
      data_back_checked:
        dormantUser && user.is_premium ? false : user.data_back_checked,
    })
    const { fullRefresh } = await saveAndGetActivityInfo(user)

    const activities = await getAllUncheckedActivities(user.id)

    if (fullRefresh) {
      await updateUser(user.id, { last_full_refresh: new Date() })
    }

    for (let i = 0; i < activities.length; i += BATCH_DOWNLOAD) {
      const batch = activities.slice(i, i + BATCH_DOWNLOAD)

      await Promise.all(
        batch.map(async (activity) => {
          const fellIds = await saveBagsFromActivity(
            user,
            activity.id,
            activity.start_date,
          )

          const indexPadded = i
            .toString()
            .padStart(activities.length.toString().length)
          console.log(
            `${indexPadded}/${activities.length} Saved ${fellIds.size} bags for ${activity.name}`,
          )
        }),
      )
    }

    await updateUser(user.id, { first_update: false })

    // Mark finished now so the client can start pulling activities & bags immediately
    finalJob = { status: "completed" }
    activeJobs.set(user.clerk_id, finalJob)
  } catch (err) {
    console.error(
      `updateActivitiesFull failed for ${user.clerk_id}:`,
      getError(err).message,
    )
    finalJob = buildFailedJob(err)
    activeJobs.set(user.clerk_id, finalJob)
  } finally {
    if (finalJob) scheduleJobCleanup(user.clerk_id, finalJob)
  }
}

export async function updateActivitiesQuick(user: User) {
  let finalJob: ActiveJob | undefined

  try {
    await updateUser(user.id, { last_update_request: new Date() })

    finalJob = { status: "completed" }
    activeJobs.set(user.clerk_id, finalJob)
  } catch (err) {
    console.error(
      `updateActivitiesQuick failed for ${user.clerk_id}:`,
      getError(err).message,
    )
    finalJob = buildFailedJob(err)
    activeJobs.set(user.clerk_id, finalJob)
  } finally {
    if (finalJob) scheduleJobCleanup(user.clerk_id, finalJob)
  }
}

export async function runDescriptionUpdateInBackground(
  user: User,
  limit?: number,
) {
  if (activeDescriptionJobs.has(user.clerk_id)) return
  if (!user.is_premium) return
  activeDescriptionJobs.add(user.clerk_id)

  try {
    const activityIds = await getAllActivityIdsForUpdate(user.id)
    const batch = limit ? activityIds.slice(0, limit) : activityIds
    if (batch.length === 0) {
      await updateUser(user.id, { data_back_checked: true })
      return
    }

    const finishedAll = await updateActivityDescription(user, batch)
    if (finishedAll && (!limit || activityIds.length <= limit)) {
      await updateUser(user.id, { data_back_checked: true })
    }
  } catch (err) {
    console.warn(
      `Background description update failed for ${user.id}:`,
      getError(err).message,
    )
  } finally {
    activeDescriptionJobs.delete(user.clerk_id)
  }
}

export async function updateActivityFromWebhook(
  user: User,
  activityId: number,
) {
  const accessToken = await getAccessTokenFromUser(user)

  const activityDetails = await getActivityDetailsFull(accessToken, activityId)

  await insertActivity({
    ...activityDetails,
    description: user.is_premium ? activityDetails.description : null,
    user_id: user.id,
    id: activityId,
  })

  await saveBagsFromActivity(user, activityId, activityDetails.start_date)
}
