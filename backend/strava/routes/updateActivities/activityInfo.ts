import { getAccessTokenFromUser } from "../../identity/tokens"
import { Activity, NewActivity } from "../../../db/schema/activities"
import { insertActivity } from "../../../db/operations/activities/insertActivity"
import { getMinMaxActivityDate } from "../../../db/operations/activities/selectActivity"
import { User } from "../../../db/schema/users"
import { updateActivity } from "../../../db/operations/activities/updateActivity"
import { makeRequest } from "../../requests/retryRequest"
import { updateUser } from "../../../db/operations/users/updateUser"
import { getError } from "../../../lib/errors/errorMessage"

// max per page allowed
const PER_PAGE = 200
const FULL_REFRESH_EVERY = 365 * 24 * 60 * 60 * 1000
const RECHECK_ACTIVITY_WITHIN = 2 * 24 * 60 * 60 * 1000

function shouldKeepRechecking(
  startDate: Date,
  elapsedTimeSec: number | null,
): boolean {
  const endTimeMs = startDate.getTime() + (elapsedTimeSec ?? 0) * 1000
  return Date.now() - endTimeMs <= RECHECK_ACTIVITY_WITHIN
}

export async function saveAndGetActivityInfo(user: User) {
  const accessToken = await getAccessTokenFromUser(user)

  const { maxDate } = await getMinMaxActivityDate(user.id)
  let page = 1
  let dataGot = true

  let params: any = {
    per_page: PER_PAGE,
  }
  const fullRefresh =
    new Date().getTime() - user.last_full_refresh.getTime() > FULL_REFRESH_EVERY

  // only search after most recent activity, except every FULL_REFRESH_EVERY ms
  if (!fullRefresh) {
    params = { ...params, after: Math.floor(maxDate.getTime() / 1000) }
    console.log("Searching activities")
  } else {
    console.log("Starting full refresh")
  }

  const activityIds: Activity[] = []

  while (dataGot) {
    const res = await makeRequest<any[]>(
      "https://www.strava.com/api/v3/athlete/activities",
      {
        method: "GET",
        params: { ...params, page },
        headers: { Authorization: `Bearer ${accessToken}` },
      },
    )

    if (!res.ok) {
      throw new Error(
        `Strava activities request failed with status ${res.response.status}`,
      )
    }

    const activities = res.data

    if (!activities || activities.length === 0) {
      dataGot = false
      console.log("All activities retrieved")
      return { activityIds, fullRefresh }
    }

    for (const data of activities) {
      const startDate = new Date(data.start_date)
      const activity: NewActivity = {
        id: data.id,
        user_id: user.id,
        name: data.name,
        distance: data.distance,
        moving_time: data.moving_time,
        elapsed_time: data.elapsed_time,
        elevation: data.total_elevation_gain,
        sport: data.sport_type || data.type,
        start_date: startDate,
        start_lat: data.start_latlng?.[0] ?? null,
        start_long: data.start_latlng?.[1] ?? null,
        average_speed: data.average_speed,
        max_speed: data.max_speed,
        summary_polyline: data.map?.summary_polyline ?? null,
        recheck_details: shouldKeepRechecking(startDate, data.elapsed_time),
      }

      console.log(`Inserting activity: ${data.name}`)
      const insertedActivities = await insertActivity(activity)
      if (insertedActivities) {
        activityIds.push(...insertedActivities)
      }
    }

    page++
  }

  return { activityIds, fullRefresh }
}

export async function getActivityDetailsFull(
  accessToken: string,
  activityId: number,
) {
  const detailRes = await makeRequest<any>(
    `https://www.strava.com/api/v3/activities/${activityId}`,
    {
      method: "GET",
      headers: { Authorization: `Bearer ${accessToken}` },
    },
  )

  if (!detailRes.ok) {
    throw new Error(`Request failed with status ${detailRes.response.status}`)
  }

  const data = detailRes.data

  return {
    name: data.name,
    description: data.description,
    distance: data.distance,
    moving_time: data.moving_time,
    elapsed_time: data.elapsed_time,
    elevation: data.total_elevation_gain,
    sport: data.sport_type || data.type,
    start_date: new Date(data.start_date),
    start_lat: data.start_latlng?.[0] ?? null,
    start_long: data.start_latlng?.[1] ?? null,
    recheck_details: shouldKeepRechecking(
      new Date(data.start_date),
      data.elapsed_time,
    ),
    average_speed: data.average_speed,
    max_speed: data.max_speed,
    summary_polyline: data.map?.summary_polyline ?? null,
    extra_data_got: true,
    checked_date: new Date(),
  }
}

export async function updateActivityDescription(
  user: User,
  activityIds: number[],
): Promise<boolean> {
  const accessToken = await getAccessTokenFromUser(user)

  for (const activityId of activityIds) {
    try {
      const activityInfo = await getActivityDetailsFull(accessToken, activityId)
      await updateActivity(activityId, activityInfo)
    } catch (err) {
      const message = getError(err).message
      if (message.includes("404")) {
        await updateActivity(activityId, {
          extra_data_got: true,
          checked_date: new Date(),
        })
        continue
      }

      console.warn(
        `Stopping description updates at activity ${activityId}: ${message}`,
      )
      return false
    }
  }

  return true
}
