import { LogoutButton } from "@/components/menu/LogoutButton"
import { ProfilePicture } from "@/components/menu/ProfilePicture"
import { OfflineModeIndicator } from "@/components/OfflineModeIndicator"
import { Text } from "@/components/utils/Text"
import { COLOURS } from "@/constants/colours"
import { router } from "expo-router"
import { Pressable, StyleSheet, View } from "react-native"

export default function ExtrasScreen() {
  return (
    <View style={styles.container}>
      <OfflineModeIndicator />
      <ProfilePicture />
      <LogoutButton />
      <Pressable onPress={() => router.push("/manual-bag")}>
        <Text>Manual Bag</Text>
      </Pressable>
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
