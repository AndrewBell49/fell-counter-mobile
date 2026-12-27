import { SearchBarInput } from "@/components/activityTab/SearchBarInput"
import { useOfflineMode } from "@/context/OfflineModeContext"
import { RequestFn, useApi } from "@/hooks/useApi"
import { ApiError } from "@/services/errors/apiError"
import React, { useEffect } from "react"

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
}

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
}: SearchBarProps<T>) {
  const { request } = useApi()
  const { isOffline } = useOfflineMode()
  const showResults = isSearching && search.trim().length > 0

  async function getSearch() {
    try {
      if (!searchFunction) {
        throw new ApiError(0, "No search function")
      }
      if (isOffline) {
        throw new ApiError(0, "Already offline")
      }
      const fromSearch = await searchFunction(search, request)
      setFromLocal(false)
      setItems(fromSearch)
      setLoadingSearch(false)
    } catch (error) {
      if (!(error instanceof ApiError)) throw error
      const fromSearch = await databaseSearch(search)
      setFromLocal(true)
      setItems(fromSearch)
      setLoadingSearch(false)
    }
  }

  useEffect(() => {
    if (!isSearching || search.trim() === "") {
      setItems([])
      setLoadingSearch(false)
    } else {
      setLoadingSearch(true)
      getSearch()
    }
  }, [search, isSearching])

  return (
    <SearchBarInput
      value={search}
      onChangeText={(s) => setSearch(s)}
      onClear={() => {
        setSearch("")
        setSelectedItem(null)
        setItems([])
        setIsSearching(false)
      }}
      selected={selectedItemText ?? null}
      isSearching={isSearching}
      onSearchingChange={setIsSearching}
      placeholder={placeholder}
      makeLowerSharp={showResults}
    />
  )
}
