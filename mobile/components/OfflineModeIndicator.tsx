import { COLOURS } from "@/constants/colours"
import { useOfflineMode } from "@/context/OfflineModeContext"
import { Ionicons } from "@expo/vector-icons"
import { Pressable, StyleSheet, Text, View } from "react-native"

export function OfflineModeIndicator() {
  const { isOffline, refresh } = useOfflineMode()
  if (!isOffline) return null

  return (
    <View style={styles.container}>
      <View style={styles.label}>
        <Ionicons name='cloud-offline-outline' size={15} color={COLOURS.text} />
        <Text style={styles.text}>Offline mode</Text>
      </View>
      <Pressable onPress={refresh} style={styles.refreshButton}>
        <Ionicons name='refresh-outline' size={15} color={COLOURS.background} />
        <Text style={styles.refreshText}>Refresh</Text>
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: COLOURS.cardSecondary,
  },
  label: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  text: {
    color: COLOURS.text,
    fontSize: 13,
    fontWeight: "600",
  },
  refreshButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 6,
    backgroundColor: COLOURS.pop,
  },
  refreshText: {
    color: COLOURS.background,
    fontSize: 12,
    fontWeight: "700",
  },
})
