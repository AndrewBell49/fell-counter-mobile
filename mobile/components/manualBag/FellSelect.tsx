import BagSearchBar from "@/components/manualBag/BagSearchBar"
import { FellSearchResults } from "@/components/manualBag/FellSearchResults"
import { FellFromSearch, getFellSearchResults } from "@/services/strava/search"
import { useState } from "react"
import { Keyboard, View } from "react-native"

interface FellSelectProps {
  selectedFell: FellFromSearch | null
  setSelectedFell: React.Dispatch<React.SetStateAction<FellFromSearch | null>>
}

export function FellSelect({ selectedFell, setSelectedFell }: FellSelectProps) {
  const [loadingSearch, setLoadingSearch] = useState(false)
  const [fells, setFells] = useState<FellFromSearch[]>([])
  const [search, setSearch] = useState("")
  const [isSearching, setIsSearching] = useState(false)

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
    </View>
  )
}
