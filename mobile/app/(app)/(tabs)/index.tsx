import { OfflineModeIndicator } from "@/components/OfflineModeIndicator"
import { Divider } from "@/components/utils/Divider"
import { Text } from "@/components/utils/Text"
import { BaggingActivities } from "@/components/visuals/BaggingActivities"
import { BagsOverTime } from "@/components/visuals/BagsOverTime"
import { CountryPie } from "@/components/visuals/CountryPie"
import { FellHeightBoxPlot } from "@/components/visuals/FellHeightBoxPlot"
import { HighFells } from "@/components/visuals/HighFells"
import { PopularFells } from "@/components/visuals/PopularFells"
import { RecentActivity } from "@/components/visuals/RecentActivity"
import { COLOURS } from "@/constants/colours"
import { useUser } from "@clerk/expo"
import { useCallback, useState } from "react"
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native"

export default function BagsScreen() {
  const { user } = useUser()
  const [refreshing, setRefreshing] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)

  const onRefresh = useCallback(() => {
    setRefreshing(true)
    setRefreshKey((k) => k + 1)

    // Brief delay so the spinner feels responsive (since local DB reads are fast)
    setTimeout(() => {
      setRefreshing(false)
    }, 500)
  }, [])

  return (
    <ScrollView
      style={styles.scrollView}
      contentContainerStyle={styles.container}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={COLOURS.text} // iOS spinner colour
          colors={[COLOURS.text]} // Android spinner colour
          progressBackgroundColor={COLOURS.card} // Android circle background
        />
      }>
      <OfflineModeIndicator />
      <Text style={styles.text}>
        Welcome, {user?.firstName ?? user?.username ?? "Bagger"}
      </Text>

      <View key={refreshKey} style={styles.visuals}>
        <RecentActivity />
        <Divider />
        <CountryPie />
        <Divider />
        <BagsOverTime />
        <Divider />
        <PopularFells />
        <Divider />
        <HighFells />
        <Divider />
        <BaggingActivities />
        <Divider />
        <FellHeightBoxPlot />
      </View>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  scrollView: {
    backgroundColor: COLOURS.background,
  },
  container: {
    display: "flex",
    flexDirection: "column",
    padding: 10,
    gap: 10,
  },
  visuals: {
    gap: 10,
  },
  text: {
    display: "flex",
    fontWeight: "bold",
    fontSize: 28,
  },
})
