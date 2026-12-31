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
  description: string | null
  date: number
}

export async function getFellSearchResults(
  search: string,
  request: RequestFn,
): Promise<FellFromSearch[]> {
  const data = await request<{ fells: FellFromSearch[] }>({
    url: `${SERVER_URL}/strava/search-fells?search=${encodeURIComponent(search)}`,
    retries: 1,
  })
  return data.fells
}
