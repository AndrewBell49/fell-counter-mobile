import BagSearchBar, {
  SearchFallbackReason,
} from "@/components/manualBag/BagSearchBar"
import { FellSearchResults } from "@/components/manualBag/FellSearchResults"
import { useDatabase } from "@/hooks/useDatabase"
import { FellFromSearch, getFellSearchResults } from "@/services/strava/search"
import { useState } from "react"
import { Keyboard, View } from "react-native"
import { Text } from "../utils/Text"

const FALLBACK_MESSAGES: Record<Exclude<SearchFallbackReason, null>, string> = {
  offline: "Can't find your fell? You're offline — showing saved fells.",
  rate_limit: "Too many searches right now — showing saved fells.",
  server: "Search server is temporarily unavailable — showing saved fells.",
  auth: "Session expired — showing saved fells.",
  client: "Couldn't complete online search — showing saved fells.",
  unknown: "Online search failed — showing saved fells.",
}

interface FellSelectProps {
  selectedFell: FellFromSearch | null
  setSelectedFell: React.Dispatch<React.SetStateAction<FellFromSearch | null>>
}

export function FellSelect({ selectedFell, setSelectedFell }: FellSelectProps) {
  const database = useDatabase()
  const [loadingSearch, setLoadingSearch] = useState(false)
  const [fells, setFells] = useState<FellFromSearch[]>([])
  const [search, setSearch] = useState("")
  const [isSearching, setIsSearching] = useState(false)
  const [fromLocal, setFromLocal] = useState(false)
  const [fallbackReason, setFallbackReason] =
    useState<SearchFallbackReason>(null)

  const showResults = isSearching && search.trim().length > 0

  return (
    <View>
      <BagSearchBar<FellFromSearch>
        setItems={setFells}
        setLoadingSearch={setLoadingSearch}
        search={search}
        setSearch={setSearch}
        selectedItemText={
          selectedFell ? `${selectedFell.name} (${selectedFell.country})` : null
        }
        setSelectedItem={setSelectedFell}
        isSearching={isSearching}
        setIsSearching={setIsSearching}
        searchFunction={getFellSearchResults}
        setFromLocal={setFromLocal}
        setFallbackReason={setFallbackReason}
        databaseSearch={(q) => database.searchFells(q)}
      />
      {showResults && (
        <FellSearchResults
          results={fells}
          loading={loadingSearch}
          onSelect={(fell) => {
            setSelectedFell(fell)
            setSearch("")
            setFells([])
            setIsSearching(false)
            setFromLocal(false)
            setFallbackReason(null)
            Keyboard.dismiss()
          }}
        />
      )}
      {fromLocal && (
        <Text>{FALLBACK_MESSAGES[fallbackReason ?? "offline"]}</Text>
      )}
    </View>
  )
}
