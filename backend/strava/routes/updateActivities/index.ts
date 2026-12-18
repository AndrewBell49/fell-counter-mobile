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
import { activeJobs } from "../../../lib/jobs/activeJobs"
import { updateUser } from "../../../db/operations/users/updateUser"
import { getAccessTokenFromUser } from "../../identity/tokens"
import { insertActivity } from "../../../db/operations/activities/insertActivity"

const BATCH_DOWNLOAD = 10

export async function updateActivitiesFull(user: User, dormantUser: boolean) {
  try {
    await updateUser(user.id, {
      last_update_request: new Date(),
      data_back_checked: dormantUser ? false : user.data_back_checked,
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

    const activityIds = await getAllActivityIdsForUpdate(user.id)
    await updateActivityDescription(user, activityIds)

    activeJobs.set(user.clerk_id, { status: "completed" })
  } catch (err) {
    console.log(getError(err).message)
    activeJobs.set(user.clerk_id, { status: "failed" })
  } finally {
    setTimeout(() => activeJobs.delete(user.clerk_id), 10 * 60 * 1000)
  }
}

export async function updateActivitiesQuick(user: User) {
  try {
    await updateUser(user.id, { last_update_request: new Date() })
    const activityIds = await getAllActivityIdsForUpdate(user.id)
    await updateActivityDescription(user, activityIds)

    activeJobs.set(user.clerk_id, { status: "completed" })
  } catch (err) {
    console.log(getError(err).message)
    activeJobs.set(user.clerk_id, { status: "failed" })
  } finally {
    setTimeout(() => activeJobs.delete(user.clerk_id), 10 * 60 * 1000)
  }
}

export async function updateActivityFromWebhook(
  user: User,
  activityId: number,
) {
  const accessToken = await getAccessTokenFromUser(user)
  const activityDetails = await getActivityDetailsFull(accessToken, activityId)
  await insertActivity({ ...activityDetails, user_id: user.id, id: activityId })

  await saveBagsFromActivity(user, activityId, activityDetails.start_date)
}
