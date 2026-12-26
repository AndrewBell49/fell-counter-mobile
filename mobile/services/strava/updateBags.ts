import { RequestFn } from "@/hooks/useApi"
import { ApiError } from "@/services/errors/apiError"
import { SERVER_URL } from "./constants"

export interface BagUpdateItem {
  fell_id: number
  temp_id: number
  activity_id: number | null
  bag_sequence: number
  bag_date: number | null
}

export type SyncStatus = "SUCCESS" | "RETRY" | "ERROR"

export async function sendBagUpdates(
  addBags: BagUpdateItem[],
  removeBagIds: number[],
  request: RequestFn,
): Promise<{ status: SyncStatus; bagMap: Map<number, number> }> {
  try {
    const resp = await request<{
      success: boolean
      bag_map: [number, number][]
    }>({
      url: `${SERVER_URL}/strava/update-bags`,
      options: {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          addBags: addBags,
          removeBagIds,
        }),
      },
      retries: 1,
    })

    return { status: "SUCCESS", bagMap: new Map<number, number>(resp.bag_map) }
  } catch (error) {
    if (error instanceof ApiError) {
      // Retriable / Temporary issues: Network (0), Timeout (408), Auth (401/403), Not Found (404), Rate Limit (429), Server Error (5xx)
      const isRetriable =
        error.status === 0 ||
        error.status === 401 ||
        error.status === 403 ||
        error.status === 404 ||
        error.status === 408 ||
        error.status === 429 ||
        error.status >= 500

      if (isRetriable) {
        return { status: "RETRY", bagMap: new Map() }
      }
    }

    // Unrecoverable validation / client bugs (e.g. 400, 422) -> Safe to discard
    return { status: "ERROR", bagMap: new Map() }
  }
}
