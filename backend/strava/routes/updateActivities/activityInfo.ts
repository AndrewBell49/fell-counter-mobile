import { getAccessTokenFromUser } from "../../identity/tokens"
import { Activity, NewActivity } from "../../../db/schema/activities"
import { insertActivity } from "../../../db/operations/activities/insertActivity"
import {
  getAllActivitiesNoExtraData,
  getMinMaxActivityDate,
} from "../../../db/operations/activities/selectActivity"
import { User } from "../../../db/schema/users"
import { updateActivity } from "../../../db/operations/activities/updateActivity"
import { makeRequest } from "../../requests/retryRequest"

// max per page allowed
const PER_PAGE = 200
const FULL_REFRESH_EVERY = 4 * 7 * 24 * 60 * 60 * 1000

export async function saveAndGetActivityInfo(user: User) {
  const accessToken = await getAccessTokenFromUser(user)

  const { maxDate } = await getMinMaxActivityDate(user.id)
  let page = 1
  let dataGot = true

  let params: any = {
    perPage: PER_PAGE,
  }
  const fullRefresh =
    new Date().getTime() - user.last_full_refresh.getTime() > FULL_REFRESH_EVERY

  // only search after most recent activity, except every FULL_REFRESH_EVERY ms
  if (!fullRefresh) {
    params = { ...params, after: Math.round(maxDate.getTime() / 1000) }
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
      const activity: NewActivity = {
        id: data.id,
        user_id: user.id,
        name: data.name,
        distance: data.distance,
        moving_time: data.moving_time,
        elapsed_time: data.elapsed_time,
        elevation: data.total_elevation_gain,
        sport: data.sport_type || data.type,
        start_date: new Date(data.start_date),
        start_lat: data.start_latlng?.[0] ?? null,
        start_long: data.start_latlng?.[1] ?? null,

        average_speed: data.average_speed,
        max_speed: data.max_speed,
        summary_polyline: data.map?.summary_polyline ?? null,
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

// Less import data (description), that required one request per activity
// Can be got in the background and isn't necessary for app functioning
export async function updateActivityDescription(user: User) {
  const activities = await getAllActivitiesNoExtraData(user.id)
  const accessToken = await getAccessTokenFromUser(user)

  for (const activity of activities) {
    let description: string | null = null

    try {
      const detailRes = await makeRequest<{ description?: string | null }>(
        `https://www.strava.com/api/v3/activities/${activity.id}`,
        {
          method: "GET",
          headers: { Authorization: `Bearer ${accessToken}` },
        },
      )

      if (!detailRes.ok) {
        throw new Error(
          `Request failed with status ${detailRes.response.status}`,
        )
      }

      description = detailRes.data.description || null

      if (description) {
        console.log(`Found description for: ${activity.name}`)
      } else {
        console.log(`No description for: ${activity.name}`)
      }

      await updateActivity(activity.id, {
        description: description,
        extra_data_got: true,
      })
    } catch (err) {
      console.warn(
        `Could not fetch description for activity ${activity.id}. Not inserting`,
      )
      return
    }
  }
}
