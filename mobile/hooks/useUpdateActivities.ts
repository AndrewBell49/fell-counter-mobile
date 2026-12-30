import { DatabaseContext } from "@/context/DatabaseContext"
import { dropTablesAndSetup } from "@/services/db/sqlite/reset"
import {
  Activity,
  Bag,
  Classification,
  Fell,
  FellClassification,
  Trig,
} from "@/services/db/sqlite/schema"
import { getItem, saveItem } from "@/services/storage/storage"
import { SERVER_URL } from "@/services/strava/constants"
import { flushPendingSync } from "@/services/strava/flushPendingSync"
import { getUpdateData } from "@/services/strava/updateData"
import { useCallback, useContext, useState } from "react"
import { Platform } from "react-native"
import { useApi } from "./useApi"

type Status = "idle" | "running" | "completed" | "ready" | "failed"

const POLL_INTERVAL_MS = 3000

export function useUpdateActivities() {
  const [status, setStatus] = useState<Status>("idle")
  const [error, setError] = useState<null | string>(null)
  const [isOffline, setIsOffline] = useState(false)
  const [isFirstUpdate, setIsFirstUpdate] = useState(false)
  const [isDormant, setIsDormant] = useState(false)
  const { request } = useApi()
  const { database, isReady } = useContext(DatabaseContext)

  const handleOfflineFallback = useCallback(() => {
    setIsOffline(true)
    setStatus("ready")
  }, [])

  async function deleteDatabase() {
    if (!database) return false
    await dropTablesAndSetup(database.db)
    return true
  }

  async function resetDatabase() {
    if (!database) return
    try {
      const res = await request<{ success: boolean }>({
        url: `${SERVER_URL}/strava/test`,
        options: { method: "GET" },
        retries: 2,
      })
      if (res.success) {
        await dropTablesAndSetup(database.db)
        setStatus("running")
        await updateDatabaseData(true)
        return true
      }
    } catch (error) {
      console.log("Error resetting database", error)
    }
    return false
  }

  async function pollStatus() {
    try {
      const res = await request<{ status: Status }>({
        url: `${SERVER_URL}/strava/update-activities/status`,
        retries: 1,
      })
      setStatus(res.status)

      if (res.status === "running") {
        setTimeout(pollStatus, POLL_INTERVAL_MS)
      } else if (res.status === "failed") {
        // A server-side Strava failure (including a 429 rate limit) must not
        // strand the app on the loading screen. Keep the existing local data
        // available and let the next app refresh retry the sync.
        setError("Update failed; using offline data")
        handleOfflineFallback()
      }
    } catch {
      handleOfflineFallback()
    }
  }

  const trigger = useCallback(async () => {
    if (status === "running") return
    setStatus("running")
    setError(null)
    setIsOffline(false)

    // 1. Flush pending offline sync items first
    if (database) {
      try {
        const syncStatus = await flushPendingSync(database, request)
        if (syncStatus === "RETRY") {
          // Server offline / network error — stop here and continue offline
          handleOfflineFallback()
          return
        }
      } catch (err) {
        handleOfflineFallback()
        return
      }
    }

    // 2. Server is online and pending items are synced — proceed with activity update
    try {
      const { message, first_update, dormant } = await request<{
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
    } catch (error) {
      console.log("Api error updating activities", error)
      handleOfflineFallback()
    }
  }, [status, database, request, handleOfflineFallback])

  const updateDatabaseData = useCallback(
    async (overrideComplete = false) => {
      if (!database || (!overrideComplete && status !== "completed")) return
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
        } catch {
          handleOfflineFallback()
          return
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
        } catch {
          handleOfflineFallback()
          return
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
          setError("Failed to save local data")
          setStatus("failed")
          return
        }

        await saveItem("lastUpdated", currentDate.getTime().toString())
        setStatus("ready")
      } catch {
        handleOfflineFallback()
      }
    },
    [status, database, request, handleOfflineFallback],
  )

  if (Platform.OS === "web") {
    return {
      trigger: () => {},
      updateDatabaseData: () => {},
      status: "ready" as Status,
      error: "",
      isOffline: false,
      isReady: true,
      isFirstUpdate: false,
      isDormant: false,
      deleteDatabase: async () => {
        return true
      },
      resetDatabase: async () => {
        return true
      },
    }
  }

  return {
    trigger,
    updateDatabaseData,
    status,
    error,
    isOffline,
    isReady,
    isFirstUpdate,
    isDormant,
    deleteDatabase,
    resetDatabase,
  }
}
