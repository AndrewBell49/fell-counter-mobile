import BagSearchBar from "@/components/manualBag/BagSearchBar"
import { FellSearchResults } from "@/components/manualBag/FellSearchResults"
import { useDatabase } from "@/hooks/useDatabase"
import { FellFromSearch, getFellSearchResults } from "@/services/strava/search"
import { useState } from "react"
import { Keyboard, View } from "react-native"
import { Text } from "../utils/Text"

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

  const showResults = isSearching && search.trim().length > 0

  return (
    <View>
      <BagSearchBar<FellFromSearch>
        setItems={setFells}
        setLoadingSearch={setLoadingSearch}
        search={search}
        setSearch={setSearch}
        selectedItemText={selectedFell?.name ?? null}
        setSelectedItem={setSelectedFell}
        isSearching={isSearching}
        setIsSearching={setIsSearching}
        searchFunction={getFellSearchResults}
        setFromLocal={setFromLocal}
        databaseSearch={(search) => database.searchFells(search)}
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
            Keyboard.dismiss()
          }}
        />
      )}
      {fromLocal && <Text>Can't find your fell? Try going online</Text>}
    </View>
  )
}
