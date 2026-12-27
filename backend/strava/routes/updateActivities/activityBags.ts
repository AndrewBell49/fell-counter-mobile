import { updateActivity } from "../../../db/operations/activities/updateActivity"
import { insertBag } from "../../../db/operations/bags/insertBag"
import { getFellsInRange } from "../../../db/operations/fells/selectFell"
import { NewBag } from "../../../db/schema/bags"
import { Fell } from "../../../db/schema/fells"
import { User } from "../../../db/schema/users"
import { getAccessTokenFromUser } from "../../identity/tokens"
import { getMaxMinLatLon } from "../../../lib/geo/latLon"
import { haversineDistance } from "../../../lib/geo/distance"
import { getActiveBagsForActivity } from "../../../db/operations/bags/selectBag"
import { deactivateBags } from "../../../db/operations/bags/updateBag"
import { makeRequest } from "../../requests/retryRequest"

const CHECK_N_POINTS = 10
const CHECK_N_SECONDS = 8
const DISTANCE_TO_COUNT = 40
const DISTANCE_TO_EXIT = 300

type FellBagState = {
  bagCount: number
  hasExited: boolean
  summitLat: number
  summitLon: number
}

export async function saveBagsFromActivity(
  user: User,
  activityId: number,
  activityStartDate: Date | null,
  refresh: boolean = false,
) {
  const accessToken = await getAccessTokenFromUser(user)

  const res = await makeRequest<{
    latlng?: { data: [number, number][] }
    time?: { data: number[] }
  }>(
    `https://www.strava.com/api/v3/activities/${activityId}/streams?keys=latlng,time&key_by_type=true`,
    {
      method: "GET",
      headers: { Authorization: `Bearer ${accessToken}` },
    },
  )

  if (!res.ok) {
    if (res.response.status === 404) {
      await updateActivity(activityId, { checked_date: new Date() })
      return new Set<number>()
    }
    throw new Error(
      `Strava streams request failed with status ${res.response.status}`,
    )
  }

  const data = res.data
  const latLng = data.latlng
  if (!latLng?.data?.length || !data.time?.data) {
    await updateActivity(activityId, { checked_date: new Date() })
    return new Set<number>()
  }

  const points = latLng.data
  const times = data.time.data

  const fellIds = new Set<number>()
  const bags: NewBag[] = []

  // Tracks per-fell state across the whole activity
  const fellBagStates = new Map<number, FellBagState>()

  const sampledPoints: { lat: number; lon: number; time: number }[] = points
    .map(([lat, lon]: [number, number], i: number) => ({
      lat,
      lon,
      time: times[i],
    }))
    .filter((_: any, i: number, arr: { time: number }[]) => {
      if (i === 0) return true
      const everyNPoints = i % CHECK_N_POINTS === 0
      const everyNSeconds = arr[i].time - arr[i - 1].time >= CHECK_N_SECONDS
      return everyNPoints || everyNSeconds
    })

  // Fetch all fells within the activity's padded bounding box once
  let activityFells: Fell[] = []

  if (sampledPoints.length > 0) {
    let rawMinLat = Infinity
    let rawMaxLat = -Infinity
    let rawMinLon = Infinity
    let rawMaxLon = -Infinity

    for (const { lat, lon } of sampledPoints) {
      if (lat < rawMinLat) rawMinLat = lat
      if (lat > rawMaxLat) rawMaxLat = lat
      if (lon < rawMinLon) rawMinLon = lon
      if (lon > rawMaxLon) rawMaxLon = lon
    }

    const extremeLat =
      Math.abs(rawMinLat) > Math.abs(rawMaxLat) ? rawMinLat : rawMaxLat
    const { minLatitude } = getMaxMinLatLon(
      rawMinLat,
      rawMinLon,
      DISTANCE_TO_COUNT,
    )
    const { maxLatitude } = getMaxMinLatLon(
      rawMaxLat,
      rawMaxLon,
      DISTANCE_TO_COUNT,
    )
    const { minLongitude } = getMaxMinLatLon(
      extremeLat,
      rawMinLon,
      DISTANCE_TO_COUNT,
    )
    const { maxLongitude } = getMaxMinLatLon(
      extremeLat,
      rawMaxLon,
      DISTANCE_TO_COUNT,
    )

    activityFells = await getFellsInRange({
      minLatitude,
      maxLatitude,
      minLongitude,
      maxLongitude,
    })
  }

  // Process points sequentially to track exit state over time
  for (const { lat, lon, time } of sampledPoints) {
    const { minLatitude, maxLatitude, minLongitude, maxLongitude } =
      getMaxMinLatLon(lat, lon, DISTANCE_TO_COUNT)

    const pointFells = activityFells.filter(
      (fell) =>
        fell.latitude >= minLatitude &&
        fell.latitude <= maxLatitude &&
        fell.longitude >= minLongitude &&
        fell.longitude <= maxLongitude,
    )

    // Update exit state for all previously bagged fells
    for (const [_, state] of fellBagStates.entries()) {
      if (!state.hasExited) {
        const distFromSummit = haversineDistance(
          lat,
          lon,
          state.summitLat,
          state.summitLon,
        )
        if (distFromSummit >= DISTANCE_TO_EXIT) {
          state.hasExited = true
        }
      }
    }

    // Check whether each nearby fell should be bagged at this point
    for (const pointFell of pointFells) {
      const state = fellBagStates.get(pointFell.id)
      const bagDate = new Date(
        (activityStartDate?.getTime() || times[0] * 1000) + time * 1000,
      )

      if (!state) {
        // First time near this fell — bag it
        fellBagStates.set(pointFell.id, {
          bagCount: 1,
          hasExited: false,
          summitLat: pointFell.latitude,
          summitLon: pointFell.longitude,
        })
        fellIds.add(pointFell.id)
        bags.push({
          fell_id: pointFell.id,
          user_id: user.id,
          activity_id: activityId,
          bag_sequence: 1,
          bag_date: bagDate,
        })
      } else if (state.hasExited) {
        // Returned to summit after exiting — bag it again
        state.bagCount++
        state.hasExited = false
        fellIds.add(pointFell.id)
        bags.push({
          fell_id: pointFell.id,
          user_id: user.id,
          activity_id: activityId,
          bag_sequence: state.bagCount,
          bag_date: bagDate,
        })
      }
      // Otherwise: already bagged and hasn't exited, or hit max — skip
    }
  }

  if (refresh) {
    const previousBags = await getActiveBagsForActivity(activityId)
    await deactivateBags(
      user.id,
      previousBags.map((b) => b.id),
    )
  }

  await Promise.all(
    bags.map(async (bag) => {
      const [bagInserted] = await insertBag(bag)
      if (bagInserted) {
        console.log(
          `Found bag of fell ${bagInserted.fell_id} at ${bagInserted.bag_date}`,
        )
      } else {
        console.error(
          `Error inserting bag: ${JSON.stringify(bag)} - didn't insert anything`,
        )
      }
    }),
  )

  const currentKeys = new Set(
    bags.map((bag) => `${bag.fell_id}:${bag.bag_sequence}`),
  )
  const existingActiveBags = await getActiveBagsForActivity(activityId)
  const staleBagIds = existingActiveBags
    .filter((b) => !currentKeys.has(`${b.fell_id}:${b.bag_sequence}`))
    .map((b) => b.id)

  if (staleBagIds.length > 0) {
    await deactivateBags(user.id, staleBagIds)
    console.log(
      `Deactivated ${staleBagIds.length} stale bag(s) for activity ${activityId}`,
    )
  }

  await updateActivity(activityId, { checked_date: new Date() })
  return fellIds
}
