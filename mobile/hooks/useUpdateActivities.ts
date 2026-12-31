import { showError } from "@/components/utils/Alert"
import { DatabaseContext } from "@/context/DatabaseContext"
import { OfflineReason } from "@/context/OfflineModeContext"
import { dropTablesAndSetup } from "@/services/db/sqlite/reset"
import {
  Activity,
  Bag,
  Classification,
  Fell,
  FellClassification,
  Trig,
} from "@/services/db/sqlite/schema"
import { ApiError } from "@/services/errors/apiError"
import { getItem, saveItem } from "@/services/storage/storage"
import { SERVER_URL } from "@/services/strava/constants"
import { flushPendingSync } from "@/services/strava/flushPendingSync"
import { getUpdateData } from "@/services/strava/updateData"
import { useCallback, useContext, useState } from "react"
import { Platform } from "react-native"
import { useApi } from "./useApi"

type Status = "idle" | "running" | "completed" | "ready" | "failed"
type JobFailureReason = "strava_rate_limit" | "strava_auth" | "unknown"

interface JobStatusResponse {
  status: Status
  reason?: JobFailureReason
  message?: string
}

const POLL_INTERVAL_MS = 3000

function reasonFromError(err: unknown): Exclude<OfflineReason, null> {
  if (err instanceof ApiError) {
    if (err.kind === "rate_limit") return "rate_limited"
    if (err.kind === "server") return "server_down"
  }
  return "offline"
}

export function useUpdateActivities() {
  const [status, setStatus] = useState<Status>("idle")
  const [error, setError] = useState<null | string>(null)
  const [isOffline, setIsOffline] = useState(false)
  const [offlineReason, setOfflineReason] = useState<OfflineReason>(null)
  const [isFirstUpdate, setIsFirstUpdate] = useState(false)
  const [isDormant, setIsDormant] = useState(false)
  const { request } = useApi()
  const { database, isReady } = useContext(DatabaseContext)

  const handleOfflineFallback = useCallback(
    (reason: Exclude<OfflineReason, null> = "offline") => {
      setIsOffline(true)
      setOfflineReason(reason)
      setStatus("ready")
    },
    [],
  )

  async function deleteDatabase() {
    if (!database) return false
    await dropTablesAndSetup(database.db)
    return true
  }

  async function resetDatabase() {
    if (!database) return false
    try {
      const res = await request<{ success: boolean }>({
        url: `${SERVER_URL}/strava/test`,
        options: { method: "GET" },
        retries: 2,
      })
      if (res.success) {
        await dropTablesAndSetup(database.db)
        setStatus("running")
        setIsOffline(false)
        setOfflineReason(null)
        await updateDatabaseData(true)
        return true
      }
      showError(
        "Couldn't reach the server to reset your database. Your local data was kept safe.",
        "Reset Failed",
      )
    } catch (err) {
      if (!(err instanceof ApiError && err.kind === "auth")) {
        const message =
          err instanceof ApiError
            ? err.message
            : "Couldn't reach the server to reset your database. Your local data was kept safe."
        showError(message, "Reset Failed")
      }
    }
    return false
  }

  async function pollStatus() {
    try {
      const res = await request<JobStatusResponse>({
        url: `${SERVER_URL}/strava/update-activities/status`,
        retries: 1,
      })

      if (res.status === "running") {
        setStatus("running")
        setTimeout(pollStatus, POLL_INTERVAL_MS)
      } else if (res.status === "failed") {
        // Silent fallback so Strava failures / rate limits never strand the user
        const reason: Exclude<OfflineReason, null> =
          res.reason === "strava_rate_limit" ? "rate_limited" : "server_down"
        setError(res.message ?? "Update failed; using saved data")
        handleOfflineFallback(reason)
      } else {
        setStatus(res.status)
      }
    } catch (err) {
      handleOfflineFallback(reasonFromError(err))
    }
  }

  const trigger = useCallback(async () => {
    if (status === "running") return
    setStatus("running")
    setError(null)
    setIsOffline(false)
    setOfflineReason(null)

    // 1. Flush pending offline sync items first
    if (database) {
      try {
        const syncStatus = await flushPendingSync(database, request)
        if (syncStatus === "RETRY") {
          handleOfflineFallback("offline")
          return
        }
      } catch (err) {
        handleOfflineFallback(reasonFromError(err))
        return
      }
    }

    // 2. Server is online and pending items are synced — proceed with activity update
    try {
      const { first_update, dormant } = await request<{
        message: string
        first_update: boolean
        dormant: boolean
      }>({
        url: `${SERVER_URL}/strava/update-activities`,
        options: { method: "POST" },
        allowedCodes: [409],
      })

      setIsFirstUpdate(first_update)
      setIsDormant(dormant)

      pollStatus()
    } catch (err) {
      handleOfflineFallback(reasonFromError(err))
    }
  }, [status, database, request, handleOfflineFallback])

  const updateDatabaseData = useCallback(
    async (overrideComplete = false) => {
      if (!database || (!overrideComplete && status !== "completed"))
        return false
      setError(null)

      try {
        const lastUpdatedItem = await getItem("lastUpdated")
        const lastUpdated = lastUpdatedItem
          ? new Date(parseInt(lastUpdatedItem))
          : null

        let currentDate: Date
        try {
          const bounds = await request<{ upperBound: number }>({
            url: `${SERVER_URL}/strava/sync-bounds`,
            retries: 1,
          })
          currentDate = new Date(bounds.upperBound)
        } catch (err) {
          handleOfflineFallback(reasonFromError(err))
          return false
        }

        let fells, trigs, classifications, fellClassifications, activities, bags
        try {
          ;[
            fells,
            trigs,
            classifications,
            fellClassifications,
            activities,
            bags,
          ] = await Promise.all([
            getUpdateData<Fell, number>(
              "fell",
              lastUpdated,
              currentDate,
              request,
            ),
            getUpdateData<Trig, number>(
              "trig",
              lastUpdated,
              currentDate,
              request,
            ),
            getUpdateData<Classification, number>(
              "classification",
              lastUpdated,
              currentDate,
              request,
            ),
            getUpdateData<FellClassification, FellClassification>(
              "fell-classification",
              lastUpdated,
              currentDate,
              request,
            ),
            getUpdateData<Activity, number>(
              "activity",
              lastUpdated,
              currentDate,
              request,
            ),
            getUpdateData<Bag, number>(
              "bag",
              lastUpdated,
              currentDate,
              request,
            ),
          ])
        } catch (err) {
          handleOfflineFallback(reasonFromError(err))
          return false
        }

        try {
          await database.applyDelta({
            removedBagIds: bags.removedItems,
            removedFellClassifications: fellClassifications.removedItems,
            removedActivityIds: activities.removedItems,
            removedClassificationIds: classifications.removedItems,
            removedFellIds: fells.removedItems,
            removedTrigFellIds: trigs.removedItems,
            fells: fells.items,
            trigs: trigs.items,
            classifications: classifications.items,
            activities: activities.items,
            fellClassifications: fellClassifications.items,
            bags: bags.items,
          })
        } catch (err) {
          console.error("SQLite write failed:", err)
          setError("Failed to save local data. Please try again.")
          setStatus("failed")
          return false
        }

        await saveItem("lastUpdated", currentDate.getTime().toString())
        setStatus("ready")
      } catch (err) {
        handleOfflineFallback(reasonFromError(err))
        return false
      }
      return true
    },
    [status, database, request, handleOfflineFallback],
  )

  if (Platform.OS === "web") {
    return {
      trigger: () => {},
      updateDatabaseData: async () => true,
      status: "ready" as Status,
      error: "",
      isOffline: false,
      offlineReason: null as OfflineReason,
      isReady: true,
      isFirstUpdate: false,
      isDormant: false,
      deleteDatabase: async () => true,
      resetDatabase: async () => true,
    }
  }

  return {
    trigger,
    updateDatabaseData,
    status,
    error,
    isOffline,
    offlineReason,
    isReady,
    isFirstUpdate,
    isDormant,
    deleteDatabase,
    resetDatabase,
  }
}
