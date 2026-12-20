import { Divider } from "@/components/utils/Divider"
import HeaderBar from "@/components/utils/HeaderBar"
import { Loading } from "@/components/utils/Loading"
import { Visual } from "@/components/utils/Visual"
import { DistanceOverTime } from "@/components/visuals/DistanceOverTime"
import { SportPie } from "@/components/visuals/SportPie"
import { COLOURS } from "@/constants/colours"
import { SportProvider } from "@/context/SportContext"
import { useDatabase } from "@/hooks/useDatabase"
import { IGetSportCount } from "@/services/db/types"
import { Stack } from "expo-router"
import { useEffect, useState } from "react"
import { ScrollView, StyleSheet, View } from "react-native"

export default function SportsScreen() {
  const database = useDatabase()
  const [allSports, setAllSports] = useState<IGetSportCount[] | null>(null)

  useEffect(() => {
    if (!database) return

    database.getSportCounts().then((sportData) => {
      setAllSports(sportData)
    })
  }, [database])

  if (!allSports) {
    return (
      <View style={styles.container}>
        <Visual title='Loading Sports'>
          <Loading />
        </Visual>
      </View>
    )
  }

  const maxIndex = allSports.reduce(
    (maxIdx, item, idx, arr) => (item.count > arr[maxIdx].count ? idx : maxIdx),
    0,
  )

  return (
    <SportProvider defaultSport={maxIndex} defaultAllSports={allSports}>
      <View style={styles.container}>
        <Stack.Screen options={{ headerShown: false }} />
        <HeaderBar text={"Sports"} />

        <ScrollView contentContainerStyle={styles.content}>
          <SportPie />
          <Divider />
          <DistanceOverTime />
        </ScrollView>
      </View>
    </SportProvider>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLOURS.background,
  },
  content: {
    padding: 20,
  },
  fellTitle: {
    fontSize: 28,
    fontWeight: "800",
    color: COLOURS.text,
    marginBottom: 4,
  },
  elevationText: {
    fontSize: 18,
    fontWeight: "600",
    color: COLOURS.textLight,
    marginBottom: 20,
  },
})
