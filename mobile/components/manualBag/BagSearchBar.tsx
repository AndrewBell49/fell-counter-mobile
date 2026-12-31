import { SearchBarInput } from "@/components/activityTab/SearchBarInput"
import { useOfflineMode } from "@/context/OfflineModeContext"
import { RequestFn, useApi } from "@/hooks/useApi"
import { ApiError, ApiErrorKind } from "@/services/errors/apiError"
import React, { useEffect } from "react"

export type SearchFallbackReason = ApiErrorKind | null

interface SearchBarProps<T> {
  search: string
  setSearch: React.Dispatch<React.SetStateAction<string>>
  setItems: React.Dispatch<React.SetStateAction<T[]>>
  setLoadingSearch: React.Dispatch<React.SetStateAction<boolean>>
  selectedItemText: string | null
  setSelectedItem: React.Dispatch<React.SetStateAction<T | null>>
  isSearching: boolean
  setIsSearching: React.Dispatch<React.SetStateAction<boolean>>
  searchFunction: ((search: string, request: RequestFn) => Promise<T[]>) | null
  databaseSearch: (search: string) => Promise<T[]>
  placeholder?: string
  setFromLocal: React.Dispatch<React.SetStateAction<boolean>>
  setFallbackReason?: React.Dispatch<React.SetStateAction<SearchFallbackReason>>
}

const DEBOUNCE_MS = 250

export default function BagSearchBar<T>({
  search,
  setSearch,
  setItems,
  setLoadingSearch,
  selectedItemText,
  setSelectedItem,
  isSearching,
  setIsSearching,
  searchFunction,
  databaseSearch,
  placeholder = "Search fells...",
  setFromLocal,
  setFallbackReason,
}: SearchBarProps<T>) {
  const { request } = useApi()
  const { isOffline, reason: offlineReason } = useOfflineMode()
  const showResults = isSearching && search.trim().length > 0

  useEffect(() => {
    if (!isSearching || search.trim() === "") {
      setItems([])
      setLoadingSearch(false)
      setFromLocal(false)
      setFallbackReason?.(null)
      return
    }

    let cancelled = false
    setLoadingSearch(true)

    const runSearch = async () => {
      try {
        if (!searchFunction) {
          const local = await databaseSearch(search)
          if (!cancelled) {
            setFromLocal(false)
            setFallbackReason?.(null)
            setItems(local)
          }
          return
        }

        if (isOffline) {
          const mappedReason: ApiErrorKind =
            offlineReason === "rate_limited"
              ? "rate_limit"
              : offlineReason === "server_down"
                ? "server"
                : "offline"
          throw new ApiError(0, "Already offline", mappedReason)
        }

        const results = await searchFunction(search, request)
        if (!cancelled) {
          setFromLocal(false)
          setFallbackReason?.(null)
          setItems(results)
        }
      } catch (error) {
        const reason: ApiErrorKind =
          error instanceof ApiError ? error.kind : "unknown"
        const local = await databaseSearch(search)
        if (!cancelled) {
          setFromLocal(true)
          setFallbackReason?.(reason)
          setItems(local)
        }
      } finally {
        if (!cancelled) {
          setLoadingSearch(false)
        }
      }
    }

    const timer = setTimeout(runSearch, searchFunction ? DEBOUNCE_MS : 0)

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [search, isSearching, isOffline, offlineReason, searchFunction])

  return (
    <SearchBarInput
      value={search}
      onChangeText={(s) => setSearch(s)}
      onClear={() => {
        setSearch("")
        setSelectedItem(null)
        setItems([])
        setIsSearching(false)
        setFromLocal(false)
        setFallbackReason?.(null)
      }}
      selected={selectedItemText ?? null}
      isSearching={isSearching}
      onSearchingChange={setIsSearching}
      placeholder={placeholder}
      makeLowerSharp={showResults}
    />
  )
}
