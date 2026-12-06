import { LogoutButton } from "@/components/menu/LogoutButton"
import { ProfilePicture } from "@/components/menu/ProfilePicture"
import { OfflineModeIndicator } from "@/components/OfflineModeIndicator"
import { COLOURS } from "@/constants/colours"
import { StyleSheet, View } from "react-native"

export default function ExtrasScreen() {
  return (
    <View style={styles.container}>
      <OfflineModeIndicator />
      <ProfilePicture />
      <LogoutButton />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    gap: 28,
    backgroundColor: COLOURS.background,
  },
})
