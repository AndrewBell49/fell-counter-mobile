import { createContext, useContext } from "react"

type OfflineMode = {
  isOffline: boolean
  refresh: () => void
}

export const OfflineModeContext = createContext<OfflineMode>({
  isOffline: false,
  refresh: () => {},
})

export function useOfflineMode() {
  return useContext(OfflineModeContext)
}
