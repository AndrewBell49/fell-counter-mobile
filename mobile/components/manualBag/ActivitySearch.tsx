import { ActivitySearchResults } from "@/components/manualBag/ActivitySearchResults"
import BagSearchBar from "@/components/manualBag/BagSearchBar"
import { useDatabase } from "@/hooks/useDatabase"
import { ActivityFromSearch } from "@/services/strava/search"
import { useState } from "react"
import { Keyboard, View } from "react-native"

interface ActivitySearchProps {
  selectedActivity: ActivityFromSearch | null
  setSelectedActivity: React.Dispatch<
    React.SetStateAction<ActivityFromSearch | null>
  >
}

export function ActivitySearch({
  selectedActivity,
  setSelectedActivity,
}: ActivitySearchProps) {
  const database = useDatabase()
  const [loadingSearch, setLoadingSearch] = useState(false)
  const [activities, setActivities] = useState<ActivityFromSearch[]>([])
  const [search, setSearch] = useState("")
  const [isSearching, setIsSearching] = useState(false)

  const showResults = isSearching && search.trim().length > 0

  return (
    <View>
      <BagSearchBar<ActivityFromSearch>
        setItems={setActivities}
        setLoadingSearch={setLoadingSearch}
        search={search}
        setSearch={setSearch}
        selectedItemText={selectedActivity?.name ?? null}
        setSelectedItem={setSelectedActivity}
        isSearching={isSearching}
        setIsSearching={setIsSearching}
        searchFunction={null}
        placeholder='Search activities...'
        setFromLocal={() => {}}
        databaseSearch={(search) => database.searchActivities(search)}
      />
      {showResults && (
        <ActivitySearchResults
          results={activities}
          loading={loadingSearch}
          onSelect={(activity) => {
            setSelectedActivity(activity)
            setSearch("")
            setActivities([])
            setIsSearching(false)
            Keyboard.dismiss()
          }}
        />
      )}
    </View>
  )
}
