import { Divider } from "@/components/utils/Divider"
import { OfflineModeIndicator } from "@/components/OfflineModeIndicator"
import { Text } from "@/components/utils/Text"
import { BagsOverTime } from "@/components/visuals/BagsOverTime"
import { CountryPie } from "@/components/visuals/CountryPie"
import { FellHeightBoxPlot } from "@/components/visuals/FellHeightBoxPlot"
import { PopularFells } from "@/components/visuals/PopularFells"
import { RecentActivity } from "@/components/visuals/RecentActivity"
import { COLOURS } from "@/constants/colours"
import { useUser } from "@clerk/expo"
import { ScrollView, StyleSheet } from "react-native"

export default function BagsScreen() {
  const { user } = useUser()

  return (
    <ScrollView
      style={styles.scrollView}
      contentContainerStyle={styles.container}>
      <OfflineModeIndicator />
      <Text style={styles.text}>
        Welcome, {user?.firstName ?? user?.username ?? "Runner"}
      </Text>
      <RecentActivity />
      <Divider />
      <CountryPie />
      <Divider />
      <BagsOverTime />
      <Divider />
      <PopularFells />
      <Divider />
      <FellHeightBoxPlot />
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
  text: {
    display: "flex",
    fontWeight: "bold",
    fontSize: 28,
  },
})
