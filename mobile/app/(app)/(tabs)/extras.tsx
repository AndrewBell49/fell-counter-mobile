import ActivityFilters from "@/components/menu/ActivityFilters"
import IncludeTrigs from "@/components/menu/IncludeTrigs"
import { LogoutButton } from "@/components/menu/LogoutButton"
import { ProfilePicture } from "@/components/menu/ProfilePicture"
import RefreshData from "@/components/menu/RefreshData"
import { OfflineModeIndicator } from "@/components/OfflineModeIndicator"
import { Button } from "@/components/utils/Button"
import { COLOURS } from "@/constants/colours"
import { router } from "expo-router"
import { ScrollView, StyleSheet } from "react-native"

export default function ExtrasScreen() {
  return (
    <ScrollView
      style={styles.scrollView}
      contentContainerStyle={styles.container}>
      <OfflineModeIndicator />
      <ProfilePicture />
      <Button
        text='Manually add bag'
        onPress={() => router.push("/manual-bag")}
        colour={COLOURS.card}
        textColour={COLOURS.text}
      />
      <IncludeTrigs />
      <ActivityFilters />
      <RefreshData />
      <LogoutButton />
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
})
