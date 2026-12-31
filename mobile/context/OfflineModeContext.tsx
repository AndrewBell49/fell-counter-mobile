import { createContext, useContext } from "react"

export type OfflineReason = "offline" | "server_down" | "rate_limited" | null

type OfflineMode = {
  isOffline: boolean
  reason: OfflineReason
  refresh: () => void
}

export const OfflineModeContext = createContext<OfflineMode>({
  isOffline: false,
  reason: null,
  refresh: () => {},
})

export function useOfflineMode() {
  return useContext(OfflineModeContext)
}
