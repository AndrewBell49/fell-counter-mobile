import { SearchBarInput } from "@/components/activityTab/SearchBarInput"
import { RequestFn, useApi } from "@/hooks/useApi"
import { useEffect } from "react"

interface SearchBarProps<T> {
  search: string
  setSearch: React.Dispatch<React.SetStateAction<string>>
  setItems: React.Dispatch<React.SetStateAction<T[]>>
  setLoadingSearch: React.Dispatch<React.SetStateAction<boolean>>
  selectedItemText: string | null
  setSelectedItem: React.Dispatch<React.SetStateAction<T | null>>
  isSearching: boolean
  setIsSearching: React.Dispatch<React.SetStateAction<boolean>>
  searchFunction: (search: string, request: RequestFn) => Promise<T[]>
  placeholder?: string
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
  placeholder = "Search fells...",
}: SearchBarProps<T>) {
  const { request } = useApi()
  const showResults = isSearching && search.trim().length > 0

  async function getSearch() {
    const fromSearch = await searchFunction(search, request)
    setItems(fromSearch)
    setLoadingSearch(false)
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
