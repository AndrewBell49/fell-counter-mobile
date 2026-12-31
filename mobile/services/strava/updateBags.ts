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

export interface BagUpdateResult {
  status: SyncStatus
  bagMap: Map<number, number>
  error?: ApiError
}

export async function sendBagUpdates(
  addBags: BagUpdateItem[],
  removeBagIds: number[],
  request: RequestFn,
): Promise<BagUpdateResult> {
  try {
    const resp = await request<{
      success: boolean
      bag_map: [number, number][]
    }>({
      url: `${SERVER_URL}/strava/update-bags`,
      options: {
        method: "POST",
        body: JSON.stringify({ addBags, removeBagIds }),
      },
      retries: 1,
    })

    return { status: "SUCCESS", bagMap: new Map<number, number>(resp.bag_map) }
  } catch (error) {
    if (error instanceof ApiError) {
      const isRetriable =
        error.kind === "offline" ||
        error.kind === "auth" ||
        error.kind === "rate_limit" ||
        error.kind === "server" ||
        error.status === 404 ||
        error.status === 408

      if (isRetriable) {
        return { status: "RETRY", bagMap: new Map(), error }
      }

      return { status: "ERROR", bagMap: new Map(), error }
    }

    return { status: "ERROR", bagMap: new Map() }
  }
}
