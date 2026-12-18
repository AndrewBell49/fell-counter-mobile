import { SearchBarInput } from "@/components/activityTab/SearchBarInput"
import { useDatabase } from "@/hooks/useDatabase"
import { View } from "react-native"

export default function SportsScreen() {
  const database = useDatabase()
  //   const [allSports, setAllSports] = useState<IGetSportCount[] | null>(null)

  //   useEffect(() => {
  //     if (!database) return

  //     database.getSportCounts().then((sportData) => {
  //       setAllSports(sportData)
  //     })
  //   }, [database])

  return (
    <View>
      <SearchBarInput
        value={filters.search}
        onChangeText={(v) => setFilters((f) => ({ ...f, search: v }))}
        onClear={() => setFilters((f) => ({ ...f, search: "" }))}
      />
    </View>
  )
}
