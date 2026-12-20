import { RequestFn } from "@/hooks/useApi"
import { SERVER_URL } from "./constants"

export interface FellFromSearch {
  id: number
  name: string
  country: string
  elevation: number
  latitude: number
  longitude: number
}

export interface ActivityFromSearch {
  id: number
  name: string
  date: number
}

export async function getFellSearchResults(
  search: string,
  request: RequestFn,
): Promise<FellFromSearch[]> {
  const data = await request<{ fells: FellFromSearch[] }>({
    url: `${SERVER_URL}/strava/search-fells?search=${search}`,
  })
  return data.fells
}

export async function getActivitySearchResults(
  search: string,
  request: RequestFn,
): Promise<ActivityFromSearch[]> {
  const data = await request<{ activities: ActivityFromSearch[] }>({
    url: `${SERVER_URL}/strava/search-activities?search=${search}`,
  })
  return data.activities
}
